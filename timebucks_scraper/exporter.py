"""Xuất danh sách nhiệm vụ TimeBucks sang JSON, CSV (UTF-8 BOM) hoặc Excel."""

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
