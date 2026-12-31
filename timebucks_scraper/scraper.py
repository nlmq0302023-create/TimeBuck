"""Logic trích xuất danh sách nhiệm vụ từ DOM TimeBucks bằng Selenium + BeautifulSoup."""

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
    match = re.search(r"(\d+(?:\.\d+)?)", cleaned)
    return round(float(match.group(1)), 4) if match else 0.0


def parse_approval_rate(raw_text: str) -> Optional[float]:
    """Chuyển tỷ lệ duyệt (VD: '98%', '94.5 %') sang số thực."""
    match = re.search(r"(\d+(?:\.\d+)?)\s*%", raw_text)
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
