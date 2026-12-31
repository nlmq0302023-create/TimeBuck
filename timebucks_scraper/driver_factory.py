"""Khởi tạo Chrome WebDriver bằng Selenium 4 + webdriver-manager."""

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
