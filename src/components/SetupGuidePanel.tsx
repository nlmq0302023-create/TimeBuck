import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ScraperConfig } from '../types/scraper';

interface SetupGuidePanelProps {
  config: ScraperConfig;
}

type OsPlatform = 'windows' | 'macos_linux';

export function SetupGuidePanel({ config }: SetupGuidePanelProps) {
  const [platform, setPlatform] = useState<OsPlatform>('windows');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const installCommand =
    platform === 'windows'
      ? `cd timebucks_selenium_scraper
python -m venv .venv
.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt`
      : `cd timebucks_selenium_scraper
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt`;

  const runCommand =
    platform === 'windows'
      ? `python main.py
# Hoặc tùy biến trực tiếp qua tham số dòng lệnh:
python main.py --max-pages ${config.maxPages} --min-payout ${config.minPayoutUsd.toFixed(2)}`
      : `python3 main.py
# Hoặc tùy biến trực tiếp qua tham số dòng lệnh:
python3 main.py --max-pages ${config.maxPages} --min-payout ${config.minPayoutUsd.toFixed(2)}`;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <section aria-label="Hướng dẫn cài đặt và chạy dự án" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Hướng dẫn cài đặt &amp; chạy Selenium
          </h1>
          <p className="text-sm text-slate-600">
            Quy trình từng bước từ lúc giải nén tệp <code className="font-mono text-xs text-slate-800">.zip</code> tới khi xuất được danh sách nhiệm vụ TimeBucks.
          </p>
        </div>

        {/* OS segmented control */}
        <div
          role="group"
          aria-label="Chọn hệ điều hành"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
        >
          <button
            type="button"
            aria-pressed={platform === 'windows'}
            onClick={() => setPlatform('windows')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              platform === 'windows'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Windows (PowerShell)
          </button>
          <button
            type="button"
            aria-pressed={platform === 'macos_linux'}
            onClick={() => setPlatform('macos_linux')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              platform === 'macos_linux'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            macOS / Linux
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {/* Step 1 */}
        <div className="p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            01. Giải nén dự án &amp; cài thư viện Python
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Nhấn nút <strong>Tải dự án .zip</strong> ở góc trên cùng bên phải, giải nén vào máy và chạy các lệnh sau trong thư mục dự án (yêu cầu Python 3.10+ và Google Chrome):
          </p>
          <div className="relative bg-[#0f172a] rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs text-slate-400">
              <span className="font-mono">
                {platform === 'windows' ? 'PowerShell' : 'Terminal (bash/zsh)'}
              </span>
              <button
                type="button"
                onClick={() => handleCopy('install', installCommand)}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
              >
                {copiedId === 'install' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[13px] font-mono text-slate-100 overflow-x-auto leading-relaxed">
              <code>{installCommand}</code>
            </pre>
          </div>
        </div>

        {/* Step 2 */}
        <div className="p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            02. Đăng nhập TimeBucks lần đầu &amp; xác minh Cloudflare
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Trang <code className="font-mono text-xs text-slate-800">pg=earn&amp;tab=tasks_tasks</code> chỉ hiển thị sau khi đăng nhập. Ở lần chạy đầu tiên, chương trình sẽ tự mở cửa sổ Chrome thật và tạm dừng tại terminal nếu gặp trang đăng nhập hoặc Cloudflare Turnstile:
          </p>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 leading-relaxed">
            <li>Hoàn tất đăng nhập tài khoản TimeBucks ngay trên cửa sổ Chrome vừa mở.</li>
            <li>Đợi danh sách nhiệm vụ tải xong hoàn toàn trên màn hình.</li>
            <li>Quay lại cửa sổ terminal và nhấn phím <kbd className="px-1.5 py-0.5 text-xs font-mono bg-slate-100 border border-slate-300 rounded">Enter</kbd> để Selenium bắt đầu thu thập dữ liệu.</li>
            <li>Từ lần chạy thứ 2 trở đi, phiên đăng nhập đã lưu trong <code className="font-mono text-xs text-slate-800">{config.chromeProfileDir}</code> sẽ tự động đăng nhập lại.</li>
          </ol>
        </div>

        {/* Step 3 */}
        <div className="p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            03. Chạy lệnh thu thập &amp; đọc tệp kết quả
          </h2>
          <div className="relative bg-[#0f172a] rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 text-xs text-slate-400">
              <span className="font-mono">Chạy CLI</span>
              <button
                type="button"
                onClick={() => handleCopy('run', runCommand)}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
              >
                {copiedId === 'run' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[13px] font-mono text-slate-100 overflow-x-auto leading-relaxed">
              <code>{runCommand}</code>
            </pre>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Kết quả được lưu tại thư mục <code className="font-mono text-xs text-slate-800">{config.outputDir}</code> dưới dạng tệp có dấu thời gian (<code className="font-mono text-xs text-slate-800">timebucks_tasks_YYYYMMDD_HHMMSS.json</code> / <code className="font-mono text-xs text-slate-800">.csv</code>).
          </p>
        </div>

        {/* Step 4 */}
        <div className="p-5 sm:p-6 space-y-2.5">
          <h2 className="text-base font-semibold text-slate-900">
            04. Xử lý khi TimeBucks thay đổi cấu trúc DOM
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Nếu kết quả báo <strong>0 nhiệm vụ</strong>, mở tệp <code className="font-mono text-xs text-slate-800">{config.outputDir}/debug_html/tasks_page_1.html</code>, sao chép phần mã bảng nhiệm vụ rồi dán vào tab <strong>Kiểm thử HTML</strong> ngay trong ứng dụng này. Khi chỉnh lại CSS selector cho đến khi bảng hiển thị đủ dữ liệu, tải lại gói <code className="font-mono text-xs text-slate-800">.zip</code> hoặc cập nhật tệp <code className="font-mono text-xs text-slate-800">config.py</code>.
          </p>
        </div>
      </div>
    </section>
  );
}
