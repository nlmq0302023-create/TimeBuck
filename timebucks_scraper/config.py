"""Cấu hình trung tâm cho trình thu thập nhiệm vụ TimeBucks."""

from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class SelectorConfig:
    """Bộ CSS Selector để đọc danh sách nhiệm vụ từ DOM TimeBucks."""

    table_container: str = "#tasks_table, .tasks-list-table, table.dataTable"
    task_row: str = "tbody tr.task-row, tbody tr[data-task-id], .task-item"
    title: str = ".task-title, td.col-title a, td:nth-child(1) a"
    category: str = ".task-category, td.col-category, td:nth-child(2)"
    payout: str = ".task-payout, td.col-payout, td:nth-child(3)"
    approval_rate: str = ".task-approval, td.col-approval, td:nth-child(4)"
    remaining: str = ".task-remaining, td.col-remaining, td:nth-child(5)"
    link: str = "a.task-view-btn, .task-title a, td:nth-child(1) a"
    next_page_button: str = ".paginate_button.next:not(.disabled), a[rel=\"next\"]"


@dataclass
class ScraperSettings:
    """Thiết lập vận hành cho Selenium WebDriver và bộ xuất dữ liệu."""

    target_url: str = "https://timebucks.com/publishers/index.php?pg=earn&tab=tasks_tasks"
    base_url: str = "https://timebucks.com"
    driver_engine: str = "selenium"
    auth_mode: str = "chrome_profile"
    headless: bool = False
    chrome_profile_dir: Path = field(default_factory=lambda: Path("./chrome_profile"))
    cookies_file: Path = field(default_factory=lambda: Path("./cookies.json"))
    wait_timeout_sec: int = 20
    page_delay_min_sec: float = 2
    page_delay_max_sec: float = 4
    max_pages: int = 5
    auto_scroll: bool = True
    min_payout_usd: float = 0.05
    export_format: str = "both"
    output_dir: Path = field(default_factory=lambda: Path("./output"))
    save_debug_html: bool = True
    selectors: SelectorConfig = field(default_factory=SelectorConfig)


DEFAULT_SETTINGS = ScraperSettings()
