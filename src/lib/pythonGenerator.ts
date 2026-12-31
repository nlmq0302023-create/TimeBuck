import type { GeneratedFile, ScraperConfig } from '../types/scraper';

function pyStr(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `"${escaped}"`;
}

function pyBool(value: boolean): string {
  return value ? 'True' : 'False';
}

function generateConfigPy(config: ScraperConfig): string {
  return `"""Cấu hình trung tâm cho trình thu thập nhiệm vụ TimeBucks."""

from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class SelectorConfig:
    """Bộ CSS Selector để đọc danh sách nhiệm vụ từ DOM TimeBucks."""

    table_container: str = ${pyStr(config.selectors.tableContainer)}
    task_row: str = ${pyStr(config.selectors.taskRow)}
    title: str = ${pyStr(config.selectors.title)}
    category: str = ${pyStr(config.selectors.category)}
    payout: str = ${pyStr(config.selectors.payout)}
    approval_rate: str = ${pyStr(config.selectors.approvalRate)}
    remaining: str = ${pyStr(config.selectors.remaining)}
    link: str = ${pyStr(config.selectors.link)}
    next_page_button: str = ${pyStr(config.selectors.nextPageButton)}


@dataclass
class ScraperSettings:
    """Thiết lập vận hành cho Selenium WebDriver và bộ xuất dữ liệu."""

    target_url: str = ${pyStr(config.targetUrl)}
    base_url: str = "https://timebucks.com"
    driver_engine: str = ${pyStr(config.driverEngine)}
    auth_mode: str = ${pyStr(config.authMode)}
    headless: bool = ${pyBool(config.headless)}
    chrome_profile_dir: Path = field(default_factory=lambda: Path(${pyStr(config.chromeProfileDir)}))
    cookies_file: Path = field(default_factory=lambda: Path(${pyStr(config.cookiesFile)}))
    wait_timeout_sec: int = ${Math.max(5, Math.round(config.waitTimeoutSec))}
    page_delay_min_sec: float = ${Number(config.pageDelayMinSec.toFixed(2))}
    page_delay_max_sec: float = ${Number(Math.max(config.pageDelayMinSec, config.pageDelayMaxSec).toFixed(2))}
    max_pages: int = ${Math.max(1, Math.round(config.maxPages))}
    auto_scroll: bool = ${pyBool(config.autoScroll)}
    min_payout_usd: float = ${Number(Math.max(0, config.minPayoutUsd).toFixed(3))}
    export_format: str = ${pyStr(config.exportFormat)}
    output_dir: Path = field(default_factory=lambda: Path(${pyStr(config.outputDir)}))
    save_debug_html: bool = ${pyBool(config.saveDebugHtml)}
    selectors: SelectorConfig = field(default_factory=SelectorConfig)


DEFAULT_SETTINGS = ScraperSettings()
`;
}

function generateDriverFactoryPy(config: ScraperConfig): string {
  const usesUndetected = config.driverEngine === 'undetected_chromedriver';

  if (usesUndetected) {
    return `"""Khởi tạo Chrome WebDriver bằng undetected-chromedriver giảm phát hiện bot."""

from pathlib import Path
import undetected_chromedriver as uc

from config import ScraperSettings


def create_driver(settings: ScraperSettings):
    """Tạo và cấu hình phiên bản Chrome chống phát hiện tự động hóa."""
    options = uc.ChromeOptions()
    options.add_argument("--window-size=1440,960")
    options.add_argument("--disable-notifications")
    options.add_argument("--lang=en-US,en;q=0.9,vi;q=0.8")

    if settings.auth_mode == "chrome_profile":
        profile_path = Path(settings.chrome_profile_dir).resolve()
        profile_path.mkdir(parents=True, exist_ok=True)
        options.add_argument(f"--user-data-dir={profile_path}")

    driver = uc.Chrome(
        options=options,
        headless=settings.headless,
        use_subprocess=True,
    )
    driver.set_page_load_timeout(max(30, settings.wait_timeout_sec * 2))
    return driver
`;
  }

  return `"""Khởi tạo Chrome WebDriver bằng Selenium 4 + webdriver-manager."""

from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

from config import ScraperSettings


def create_driver(settings: ScraperSettings) -> webdriver.Chrome:
    """Tạo Chrome WebDriver với các cờ giảm dấu vết automation."""
    options = Options()
    options.add_argument("--window-size=1440,960")
    options.add_argument("--disable-blink-features=AutomationControlled")
    options.add_argument("--disable-notifications")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--lang=en-US,en;q=0.9,vi;q=0.8")

    options.add_experimental_option("excludeSwitches", ["enable-automation"])
    options.add_experimental_option("useAutomationExtension", False)

    if settings.headless:
        options.add_argument("--headless=new")

    if settings.auth_mode == "chrome_profile":
        profile_path = Path(settings.chrome_profile_dir).resolve()
        profile_path.mkdir(parents=True, exist_ok=True)
        options.add_argument(f"--user-data-dir={profile_path}")

    service = Service(ChromeDriverManager().install())
    driver = webdriver.Chrome(service=service, options=options)
    driver.set_page_load_timeout(max(30, settings.wait_timeout_sec * 2))

    # Ẩn thuộc tính navigator.webdriver cơ bản
    driver.execute_cdp_cmd(
        "Page.addScriptToEvaluateOnNewDocument",
        {
            "source": """
                Object.defineProperty(navigator, 'webdriver', {
                    get: () => undefined
                });
            """
        },
    )
    return driver
`;
}

function generateAuthPy(): string {
  return `"""Quản lý đăng nhập, lưu/nạp cookie và chờ xác minh Cloudflare cho TimeBucks."""

import json
import logging
import os
import time
from pathlib import Path

from config import ScraperSettings

logger = logging.getLogger(__name__)


def is_login_or_challenge_page(driver) -> bool:
    """Kiểm tra trình duyệt có đang dừng ở trang đăng nhập hoặc Cloudflare không."""
    current_url = (driver.current_url or "").lower()
    page_title = (driver.title or "").lower()
    page_source = (driver.page_source or "")[:5000].lower()

    if any(token in current_url for token in ("login", "signin", "auth")):
        return True
    if any(token in page_title for token in ("just a moment", "attention required", "cloudflare")):
        return True
    if "cf-browser-verification" in page_source or "turnstile" in page_source:
        return True
    return False


def save_cookies(driver, cookies_path: Path) -> None:
    """Lưu toàn bộ cookie phiên hiện tại ra tệp JSON."""
    cookies_path.parent.mkdir(parents=True, exist_ok=True)
    cookies = driver.get_cookies()
    cookies_path.write_text(json.dumps(cookies, indent=2, ensure_ascii=False), encoding="utf-8")
    logger.info("Đã lưu %d cookie vào %s", len(cookies), cookies_path)


def _read_cookies_source(settings: ScraperSettings):
    """Đọc danh sách cookie từ biến môi trường TIMEBUCKS_COOKIES_JSON hoặc tệp cookies.json."""
    env_cookies = os.environ.get("TIMEBUCKS_COOKIES_JSON", "").strip()
    if env_cookies:
        logger.info("Đang nạp cookie từ biến môi trường TIMEBUCKS_COOKIES_JSON")
        return json.loads(env_cookies)

    cookies_path = Path(settings.cookies_file)
    if cookies_path.exists():
        return json.loads(cookies_path.read_text(encoding="utf-8"))

    logger.warning("Không tìm thấy tệp cookie tại %s", cookies_path)
    return None


def load_cookies(driver, settings: ScraperSettings) -> bool:
    """Nạp cookie đã lưu vào miền timebucks.com trước khi truy cập trang nhiệm vụ."""
    raw_cookies = _read_cookies_source(settings)
    if not raw_cookies:
        return False

    driver.get(settings.base_url)
    time.sleep(2)

    loaded = 0
    for cookie in raw_cookies:
        cleaned = {
            "name": cookie["name"],
            "value": cookie["value"],
            "path": cookie.get("path", "/"),
        }
        if cookie.get("domain"):
            cleaned["domain"] = cookie["domain"]
        if cookie.get("secure") is not None:
            cleaned["secure"] = bool(cookie["secure"])
        if cookie.get("expiry"):
            cleaned["expiry"] = int(cookie["expiry"])
        try:
            driver.add_cookie(cleaned)
            loaded += 1
        except Exception as exc:
            logger.debug("Bỏ qua cookie %s: %s", cookie.get("name"), exc)

    logger.info("Đã nạp %d/%d cookie thành công", loaded, len(raw_cookies))
    return loaded > 0


def ensure_authenticated(driver, settings: ScraperSettings) -> None:
    """Đảm bảo phiên trình duyệt đã đăng nhập và mở đúng trang nhiệm vụ TimeBucks."""
    if settings.auth_mode == "cookies" or os.environ.get("TIMEBUCKS_COOKIES_JSON", "").strip():
        load_cookies(driver, settings)

    logger.info("Đang mở trang mục tiêu: %s", settings.target_url)
    driver.get(settings.target_url)
    time.sleep(3)

    if is_login_or_challenge_page(driver):
        if settings.headless:
            raise RuntimeError(
                "Phát hiện trang đăng nhập hoặc Cloudflare khi chạy ở chế độ headless. "
                "Hãy tắt headless=False để đăng nhập lần đầu và lưu Chrome Profile/Cookie."
            )

        print("\\n" + "=" * 70)
        print("YÊU CẦU XÁC MINH / ĐĂNG NHẬP THỦ CÔNG")
        print("1. Vui lòng hoàn tất bước đăng nhập TimeBucks và xác minh Cloudflare trên Chrome.")
        print("2. Đảm bảo trang 'Earn -> Tasks' đã hiển thị danh sách nhiệm vụ.")
        print("3. Quay lại terminal này và nhấn phím [ENTER] để tiếp tục quét.")
        print("=" * 70)
        input(">> Nhấn ENTER sau khi đã thấy danh sách nhiệm vụ: ")

        if "tab=tasks_tasks" not in (driver.current_url or ""):
            driver.get(settings.target_url)
            time.sleep(3)

        if settings.auth_mode in ("manual_login", "cookies"):
            save_cookies(driver, Path(settings.cookies_file))
`;
}

function generateScraperPy(): string {
  return `"""Logic trích xuất danh sách nhiệm vụ từ DOM TimeBucks bằng Selenium + BeautifulSoup."""

from dataclasses import asdict, dataclass
import logging
import random
import re
import time
from pathlib import Path
from typing import List, Optional, Tuple
from urllib.parse import urljoin

from bs4 import BeautifulSoup
from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from config import ScraperSettings

logger = logging.getLogger(__name__)


@dataclass
class TimeBucksTask:
    """Cấu trúc dữ liệu chuẩn cho một nhiệm vụ TimeBucks."""

    task_id: str
    title: str
    category: str
    payout_usd: float
    payout_raw: str
    approval_rate: Optional[float]
    approval_raw: str
    remaining: str
    url: str
    page_number: int

    def to_dict(self) -> dict:
        return asdict(self)


def parse_payout_usd(raw_text: str) -> float:
    """Chuyển chuỗi tiền thưởng (VD: '$0.450', 'USD 1.25') sang số thực USD."""
    cleaned = raw_text.replace(",", "").strip()
    match = re.search(r"(\\d+(?:\\.\\d+)?)", cleaned)
    return round(float(match.group(1)), 4) if match else 0.0


def parse_approval_rate(raw_text: str) -> Optional[float]:
    """Chuyển tỷ lệ duyệt (VD: '98%', '94.5 %') sang số thực."""
    match = re.search(r"(\\d+(?:\\.\\d+)?)\\s*%", raw_text)
    return round(float(match.group(1)), 2) if match else None


def _select_first_text(node, selector: str) -> str:
    if not selector.strip():
        return ""
    found = node.select_one(selector)
    return " ".join(found.get_text(" ", strip=True).split()) if found else ""


def _select_first_href(node, selector: str, base_url: str) -> str:
    if not selector.strip():
        return ""
    found = node.select_one(selector)
    if found and found.get("href"):
        return urljoin(base_url, str(found.get("href")).strip())
    return ""


class TimeBucksTaskScraper:
    """Trình quét nhiệm vụ TimeBucks hỗ trợ chờ AJAX, cuộn trang và phân trang."""

    def __init__(self, driver, settings: ScraperSettings):
        self.driver = driver
        self.settings = settings

    def _random_delay(self) -> None:
        low = min(self.settings.page_delay_min_sec, self.settings.page_delay_max_sec)
        high = max(self.settings.page_delay_min_sec, self.settings.page_delay_max_sec)
        sleep_time = random.uniform(max(0.2, low), max(0.5, high))
        logger.debug("Tạm nghỉ %.2f giây...", sleep_time)
        time.sleep(sleep_time)

    def _wait_for_tasks_loaded(self) -> None:
        wait = WebDriverWait(self.driver, self.settings.wait_timeout_sec)
        selector = self.settings.selectors.task_row
        try:
            wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, selector)))
            logger.info("Đã phát hiện danh sách nhiệm vụ khớp selector: %s", selector)
        except TimeoutException:
            logger.warning(
                "Hết thời gian chờ (%ds) cho selector '%s'. Sẽ thử phân tích HTML hiện tại.",
                self.settings.wait_timeout_sec,
                selector,
            )

    def _scroll_page(self) -> None:
        if not self.settings.auto_scroll:
            return
        last_height = self.driver.execute_script("return document.body.scrollHeight")
        for _ in range(3):
            self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
            time.sleep(1.2)
            new_height = self.driver.execute_script("return document.body.scrollHeight")
            if new_height == last_height:
                break
            last_height = new_height

    def _save_debug_snapshot(self, page_number: int) -> None:
        if not self.settings.save_debug_html:
            return
        debug_dir = Path(self.settings.output_dir) / "debug_html"
        debug_dir.mkdir(parents=True, exist_ok=True)
        html_file = debug_dir / f"tasks_page_{page_number}.html"
        html_file.write_text(self.driver.page_source, encoding="utf-8")
        logger.info("Đã lưu bản chụp HTML gỡ lỗi tại %s", html_file)

    def parse_html(self, html: str, page_number: int) -> List[TimeBucksTask]:
        """Phân tích HTML trang nhiệm vụ bằng BeautifulSoup để tránh StaleElement."""
        soup = BeautifulSoup(html, "html.parser")
        sel = self.settings.selectors
        rows = soup.select(sel.task_row)

        tasks: List[TimeBucksTask] = []
        for idx, row in enumerate(rows, start=1):
            title = _select_first_text(row, sel.title)
            if not title:
                continue

            category = _select_first_text(row, sel.category) or "Uncategorized"
            payout_raw = _select_first_text(row, sel.payout) or "$0.000"
            payout_usd = parse_payout_usd(payout_raw)

            if payout_usd < self.settings.min_payout_usd:
                continue

            approval_raw = _select_first_text(row, sel.approval_rate)
            approval_rate = parse_approval_rate(approval_raw)
            remaining = _select_first_text(row, sel.remaining)
            url = _select_first_href(row, sel.link, self.settings.base_url)

            task_id = (
                str(row.get("data-task-id") or row.get("id") or "").strip()
                or f"p{page_number}-r{idx}"
            )

            tasks.append(
                TimeBucksTask(
                    task_id=task_id,
                    title=title,
                    category=category,
                    payout_usd=payout_usd,
                    payout_raw=payout_raw,
                    approval_rate=approval_rate,
                    approval_raw=approval_raw,
                    remaining=remaining,
                    url=url,
                    page_number=page_number,
                )
            )
        return tasks

    def _go_to_next_page(self) -> bool:
        next_selector = self.settings.selectors.next_page_button.strip()
        if not next_selector:
            return False

        try:
            buttons = self.driver.find_elements(By.CSS_SELECTOR, next_selector)
            for btn in buttons:
                if btn.is_displayed() and btn.is_enabled():
                    self.driver.execute_script(
                        "arguments[0].scrollIntoView({block: 'center'});", btn
                    )
                    time.sleep(0.4)
                    btn.click()
                    return True
        except WebDriverException as exc:
            logger.debug("Không thể chuyển trang kế tiếp: %s", exc)
        return False

    def scrape_all_pages(self) -> List[TimeBucksTask]:
        """Quét toàn bộ nhiệm vụ qua các trang (tối đa max_pages) và loại trùng."""
        all_tasks: List[TimeBucksTask] = []
        seen_keys: set[Tuple[str, str]] = set()

        for page in range(1, self.settings.max_pages + 1):
            logger.info("--- Đang quét trang %d/%d ---", page, self.settings.max_pages)
            self._wait_for_tasks_loaded()
            self._scroll_page()
            self._save_debug_snapshot(page)

            page_tasks = self.parse_html(self.driver.page_source, page_number=page)
            added = 0
            for task in page_tasks:
                dedupe_key = (task.title.lower(), task.url)
                if dedupe_key not in seen_keys:
                    seen_keys.add(dedupe_key)
                    all_tasks.append(task)
                    added += 1

            logger.info("Trang %d: thu được %d nhiệm vụ mới (tổng: %d)", page, added, len(all_tasks))

            if page >= self.settings.max_pages:
                break
            if not self._go_to_next_page():
                logger.info("Không còn nút chuyển trang tiếp theo. Dừng quét.")
                break

            self._random_delay()

        return all_tasks
`;
}

function generateExporterPy(): string {
  return `"""Xuất danh sách nhiệm vụ TimeBucks sang JSON, CSV (UTF-8 BOM) hoặc Excel."""

import csv
from datetime import datetime
import json
import logging
from pathlib import Path
from typing import List

from config import ScraperSettings
from scraper import TimeBucksTask

logger = logging.getLogger(__name__)


def export_tasks(tasks: List[TimeBucksTask], settings: ScraperSettings) -> List[Path]:
    """Lưu danh sách nhiệm vụ theo định dạng đã chọn và cập nhật bản tasks_latest.*."""
    output_dir = Path(settings.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    rows = [task.to_dict() for task in tasks]
    written_files: List[Path] = []

    if settings.export_format in ("json", "both"):
        payload = json.dumps(rows, indent=2, ensure_ascii=False)
        json_path = output_dir / f"timebucks_tasks_{timestamp}.json"
        latest_json = output_dir / "tasks_latest.json"
        json_path.write_text(payload, encoding="utf-8")
        latest_json.write_text(payload, encoding="utf-8")
        written_files.extend([json_path, latest_json])
        logger.info("Đã xuất JSON: %s (và %s)", json_path, latest_json)

    if settings.export_format in ("csv", "both"):
        csv_path = output_dir / f"timebucks_tasks_{timestamp}.csv"
        latest_csv = output_dir / "tasks_latest.csv"
        fieldnames = (
            list(rows[0].keys())
            if rows
            else [
                "task_id",
                "title",
                "category",
                "payout_usd",
                "payout_raw",
                "approval_rate",
                "approval_raw",
                "remaining",
                "url",
                "page_number",
            ]
        )
        # Dùng utf-8-sig để mở trực tiếp trên Microsoft Excel không bị lỗi tiếng Việt
        for target_csv in (csv_path, latest_csv):
            with target_csv.open("w", newline="", encoding="utf-8-sig") as handle:
                writer = csv.DictWriter(handle, fieldnames=fieldnames)
                writer.writeheader()
                writer.writerows(rows)
        written_files.extend([csv_path, latest_csv])
        logger.info("Đã xuất CSV: %s (và %s)", csv_path, latest_csv)

    if settings.export_format == "excel":
        import pandas as pd

        xlsx_path = output_dir / f"timebucks_tasks_{timestamp}.xlsx"
        latest_xlsx = output_dir / "tasks_latest.xlsx"
        df = pd.DataFrame(rows)
        df.to_excel(xlsx_path, index=False, engine="openpyxl")
        df.to_excel(latest_xlsx, index=False, engine="openpyxl")
        written_files.extend([xlsx_path, latest_xlsx])
        logger.info("Đã xuất Excel: %s (và %s)", xlsx_path, latest_xlsx)

    return written_files
`;
}

function generateGitPusherPy(): string {
  return `"""Tự động git add, commit và push các tệp nhiệm vụ đã quét lên GitHub."""

from datetime import datetime, timezone
import logging
from pathlib import Path
import subprocess
from typing import Iterable, Optional

logger = logging.getLogger(__name__)


def _run_git(args: list[str], cwd: Path) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        check=False,
    )


def find_git_root(start_path: Path) -> Optional[Path]:
    """Tìm thư mục gốc của kho lưu trữ Git."""
    result = _run_git(["rev-parse", "--show-toplevel"], cwd=start_path)
    if result.returncode == 0 and result.stdout.strip():
        return Path(result.stdout.strip())
    return None


def push_task_files_to_git(
    files: Iterable[Path],
    commit_message: Optional[str] = None,
    remote: str = "origin",
) -> bool:
    """Chỉ stage các tệp kết quả nhiệm vụ (không bao giờ add cookie/profile) rồi commit & push."""
    resolved_files = [Path(f).resolve() for f in files if Path(f).exists()]
    if not resolved_files:
        logger.warning("Không có tệp kết quả nào để push lên Git.")
        return False

    repo_root = find_git_root(resolved_files[0].parent)
    if repo_root is None:
        raise RuntimeError(
            "Thư mục hiện tại không nằm trong một Git repository. "
            "Hãy clone repo từ GitHub trước khi dùng --push-git."
        )

    rel_paths = [str(f.relative_to(repo_root)) for f in resolved_files]
    add_res = _run_git(["add", "--", *rel_paths], cwd=repo_root)
    if add_res.returncode != 0:
        raise RuntimeError(f"git add thất bại: {add_res.stderr.strip()}")

    diff_res = _run_git(["diff", "--cached", "--quiet"], cwd=repo_root)
    if diff_res.returncode == 0:
        logger.info("Danh sách nhiệm vụ không có thay đổi mới so với commit gần nhất.")
        return False

    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    message = commit_message or f"chore(tasks): update TimeBucks tasks ({timestamp})"

    commit_res = _run_git(["commit", "-m", message], cwd=repo_root)
    if commit_res.returncode != 0:
        raise RuntimeError(f"git commit thất bại: {commit_res.stderr.strip()}")

    push_res = _run_git(["push", remote, "HEAD"], cwd=repo_root)
    if push_res.returncode != 0:
        raise RuntimeError(f"git push thất bại: {push_res.stderr.strip()}")

    logger.info("Đã commit và push %d tệp nhiệm vụ lên %s.", len(rel_paths), remote)
    return True
`;
}

function generateMainPy(): string {
  return `"""Điểm chạy chính (CLI) cho dự án thu thập nhiệm vụ TimeBucks bằng Selenium."""

import argparse
import logging
import sys

from auth import ensure_authenticated
from config import ScraperSettings
from driver_factory import create_driver
from exporter import export_tasks
from git_pusher import push_task_files_to_git
from scraper import TimeBucksTaskScraper


def configure_logging(verbose: bool = False) -> None:
    level = logging.DEBUG if verbose else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)-7s | %(message)s",
        datefmt="%H:%M:%S",
    )


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Lấy danh sách nhiệm vụ từ TimeBucks bằng Python và Selenium."
    )
    parser.add_argument(
        "--max-pages",
        type=int,
        default=None,
        help="Ghi đè số trang tối đa cần quét.",
    )
    parser.add_argument(
        "--min-payout",
        type=float,
        default=None,
        help="Lọc nhiệm vụ có mức thưởng tối thiểu (USD).",
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        help="Bật chế độ chạy ẩn trình duyệt (chỉ nên dùng sau khi đã đăng nhập).",
    )
    parser.add_argument(
        "--push-git",
        action="store_true",
        help="Tự động commit và push tệp tasks_latest.* lên GitHub sau khi quét xong.",
    )
    parser.add_argument(
        "--commit-message",
        type=str,
        default=None,
        help="Nội dung commit tùy chỉnh khi dùng kèm --push-git.",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Hiển thị nhật ký chi tiết mức DEBUG.",
    )
    return parser


def main() -> int:
    args = build_arg_parser().parse_args()
    configure_logging(verbose=args.verbose)

    settings = ScraperSettings()
    if args.max_pages is not None:
        settings.max_pages = max(1, args.max_pages)
    if args.min_payout is not None:
        settings.min_payout_usd = max(0.0, args.min_payout)
    if args.headless:
        settings.headless = True

    driver = None
    try:
        driver = create_driver(settings)
        ensure_authenticated(driver, settings)

        scraper = TimeBucksTaskScraper(driver, settings)
        tasks = scraper.scrape_all_pages()

        if not tasks:
            logging.warning(
                "Không trích xuất được nhiệm vụ nào. Hãy kiểm tra tệp HTML gỡ lỗi trong '%s/debug_html' "
                "và cập nhật CSS selector trong config.py.",
                settings.output_dir,
            )

        output_files = export_tasks(tasks, settings)
        print(f"\\nHoàn tất! Đã lấy được {len(tasks)} nhiệm vụ.")
        for file_path in output_files:
            print(f"  - Tệp kết quả: {file_path}")

        if args.push_git:
            latest_files = [p for p in output_files if p.name.startswith("tasks_latest.")]
            pushed = push_task_files_to_git(
                latest_files or output_files,
                commit_message=args.commit_message,
            )
            if pushed:
                print("  - Đã tự động commit & push danh sách nhiệm vụ lên GitHub!")
        return 0
    except KeyboardInterrupt:
        logging.info("Người dùng đã dừng chương trình.")
        return 130
    except Exception as exc:
        logging.exception("Lỗi trong quá trình chạy scraper: %s", exc)
        return 1
    finally:
        if driver is not None:
            driver.quit()


if __name__ == "__main__":
    sys.exit(main())
`;
}

function generateRequirementsTxt(config: ScraperConfig): string {
  const lines = [
    'selenium>=4.27.0',
    'beautifulsoup4>=4.12.3',
  ];

  if (config.driverEngine === 'undetected_chromedriver') {
    lines.push('undetected-chromedriver>=3.5.5');
    lines.push('setuptools>=75.0.0');
  } else {
    lines.push('webdriver-manager>=4.0.2');
  }

  if (config.exportFormat === 'excel') {
    lines.push('pandas>=2.2.3');
    lines.push('openpyxl>=3.1.5');
  }

  return `${lines.join('\n')}\n`;
}

function generateReadmeMd(config: ScraperConfig): string {
  const authLabel =
    config.authMode === 'chrome_profile'
      ? 'Chrome Profile cục bộ (giữ phiên đăng nhập tự động)'
      : config.authMode === 'cookies'
        ? 'Nạp Cookie từ cookies.json hoặc TIMEBUCKS_COOKIES_JSON'
        : 'Đăng nhập thủ công & lưu cookie';

  return `# TimeBucks Tasks Scraper (Python + Selenium)

Dự án Python sử dụng Selenium và BeautifulSoup để thu thập danh sách nhiệm vụ từ:
\`${config.targetUrl}\`

## Cấu hình hiện tại

- **Trình điều khiển**: \`${config.driverEngine}\`
- **Cơ chế xác thực**: ${authLabel}
- **Số trang tối đa**: ${config.maxPages}
- **Mức thưởng tối thiểu**: $${config.minPayoutUsd.toFixed(3)}
- **Định dạng xuất**: \`${config.exportFormat}\` (lưu tại \`${config.outputDir}\`)

## 1. Cài đặt môi trường

Yêu cầu Python 3.10 trở lên và trình duyệt Google Chrome đã cài sẵn trên máy.

\`\`\`bash
python -m venv .venv

# Windows (PowerShell)
.venv\\Scripts\\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
\`\`\`

## 2. Chạy chương trình & tự động push nhiệm vụ lên GitHub

\`\`\`bash
# Chạy quét nhiệm vụ bình thường
python main.py

# Quét xong và tự động git commit + git push tệp tasks_latest.* lên GitHub
python main.py --push-git
\`\`\`

### Tham số dòng lệnh hữu ích

\`\`\`bash
# Quét tối đa 10 trang, lọc nhiệm vụ từ $0.20 trở lên và push lên GitHub
python main.py --max-pages 10 --min-payout 0.20 --push-git

# Chạy ẩn trình duyệt (chỉ dùng sau khi đã đăng nhập thành công lần đầu)
python main.py --headless --push-git
\`\`\`

## 3. Lưu ý bảo mật & Cloudflare

1. **Không bao giờ commit \`cookies.json\` hoặc \`chrome_profile/\`** lên repository công khai (đã được chặn sẵn trong \`.gitignore\`).
2. **Đăng nhập & Cloudflare**: Trang \`tasks_tasks\` yêu cầu tài khoản đã đăng nhập và có Cloudflare bảo vệ. Lần chạy đầu tiên hãy giữ \`headless = False\` để tự đăng nhập trên Chrome.
3. **Chạy trên GitHub Actions**: Nếu dùng workflow \`.github/workflows/scrape_timebucks.yml\`, thêm Secret tên \`TIMEBUCKS_COOKIES_JSON\` trong **Settings -> Secrets and variables -> Actions** của repo (lưu ý IP datacenter của GitHub Actions có thể vẫn bị Cloudflare yêu cầu xác minh; chạy trên máy cá nhân với \`--push-git\` là ổn định nhất).
`;
}

export function generatePythonProject(config: ScraperConfig): GeneratedFile[] {
  return [
    {
      path: 'main.py',
      language: 'python',
      description: 'Điểm chạy chính, đọc tham số CLI (--push-git, --headless) và điều phối luồng quét',
      content: generateMainPy(),
    },
    {
      path: 'config.py',
      language: 'python',
      description: 'Cấu hình URL, Chrome Profile, bộ lọc và CSS selector',
      content: generateConfigPy(config),
    },
    {
      path: 'driver_factory.py',
      language: 'python',
      description: 'Khởi tạo Chrome WebDriver với tùy chọn chống phát hiện automation',
      content: generateDriverFactoryPy(config),
    },
    {
      path: 'auth.py',
      language: 'python',
      description: 'Quản lý đăng nhập thủ công, Cloudflare và nạp cookie từ tệp hoặc biến môi trường',
      content: generateAuthPy(),
    },
    {
      path: 'scraper.py',
      language: 'python',
      description: 'Chờ tải AJAX, cuộn trang, phân trang và trích xuất nhiệm vụ bằng BeautifulSoup',
      content: generateScraperPy(),
    },
    {
      path: 'exporter.py',
      language: 'python',
      description: 'Xuất kết quả nhiệm vụ sang JSON, CSV (UTF-8 BOM), Excel và bản tasks_latest.*',
      content: generateExporterPy(),
    },
    {
      path: 'git_pusher.py',
      language: 'python',
      description: 'Tự động stage, commit và push tệp tasks_latest.* lên GitHub an toàn',
      content: generateGitPusherPy(),
    },
    {
      path: 'requirements.txt',
      language: 'text',
      description: 'Danh sách thư viện Python cần cài qua pip',
      content: generateRequirementsTxt(config),
    },
    {
      path: 'README.md',
      language: 'markdown',
      description: 'Hướng dẫn cài đặt, chạy lệnh --push-git và lưu ý Cloudflare',
      content: generateReadmeMd(config),
    },
  ];
}
