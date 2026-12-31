"""Điểm chạy chính (CLI) cho dự án thu thập nhiệm vụ TimeBucks bằng Selenium."""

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
        print(f"\nHoàn tất! Đã lấy được {len(tasks)} nhiệm vụ.")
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
