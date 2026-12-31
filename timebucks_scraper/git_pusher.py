"""Tự động git add, commit và push các tệp nhiệm vụ đã quét lên GitHub."""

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
