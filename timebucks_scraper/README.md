# TimeBucks Tasks Scraper (Python + Selenium)

Dự án Python sử dụng Selenium và BeautifulSoup để thu thập danh sách nhiệm vụ từ:
`https://timebucks.com/publishers/index.php?pg=earn&tab=tasks_tasks`

## Cấu hình hiện tại

- **Trình điều khiển**: `selenium`
- **Cơ chế xác thực**: Chrome Profile cục bộ (giữ phiên đăng nhập tự động)
- **Số trang tối đa**: 5
- **Mức thưởng tối thiểu**: $0.050
- **Định dạng xuất**: `both` (lưu tại `./output`)

## 1. Cài đặt môi trường

Yêu cầu Python 3.10 trở lên và trình duyệt Google Chrome đã cài sẵn trên máy.

```bash
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

## 2. Chạy chương trình & tự động push nhiệm vụ lên GitHub

```bash
# Chạy quét nhiệm vụ bình thường
python main.py

# Quét xong và tự động git commit + git push tệp tasks_latest.* lên GitHub
python main.py --push-git
```

### Tham số dòng lệnh hữu ích

```bash
# Quét tối đa 10 trang, lọc nhiệm vụ từ $0.20 trở lên và push lên GitHub
python main.py --max-pages 10 --min-payout 0.20 --push-git

# Chạy ẩn trình duyệt (chỉ dùng sau khi đã đăng nhập thành công lần đầu)
python main.py --headless --push-git
```

## 3. Lưu ý bảo mật & Cloudflare

1. **Không bao giờ commit `cookies.json` hoặc `chrome_profile/`** lên repository công khai (đã được chặn sẵn trong `.gitignore`).
2. **Đăng nhập & Cloudflare**: Trang `tasks_tasks` yêu cầu tài khoản đã đăng nhập và có Cloudflare bảo vệ. Lần chạy đầu tiên hãy giữ `headless = False` để tự đăng nhập trên Chrome.
3. **Chạy trên GitHub Actions**: Nếu dùng workflow `.github/workflows/scrape_timebucks.yml`, thêm Secret tên `TIMEBUCKS_COOKIES_JSON` trong **Settings -> Secrets and variables -> Actions** của repo (lưu ý IP datacenter của GitHub Actions có thể vẫn bị Cloudflare yêu cầu xác minh; chạy trên máy cá nhân với `--push-git` là ổn định nhất).
