"""Quản lý đăng nhập, lưu/nạp cookie và chờ xác minh Cloudflare cho TimeBucks."""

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

        print("\n" + "=" * 70)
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
