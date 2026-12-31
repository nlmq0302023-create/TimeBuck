import { RotateCcw } from 'lucide-react';
import type {
  AuthMode,
  DriverEngine,
  ExportFormat,
  ScraperConfig,
  SelectorConfig,
} from '../types/scraper';
import type { ConfigValidationErrors } from '../lib/configStorage';

interface ConfigPanelProps {
  config: ScraperConfig;
  errors: ConfigValidationErrors;
  onChangeConfig: (next: ScraperConfig) => void;
  onResetDefaults: () => void;
}

const SELECTOR_FIELDS: Array<{
  key: keyof SelectorConfig;
  label: string;
  hint: string;
}> = [
  {
    key: 'tableContainer',
    label: 'Khung bảng nhiệm vụ (table_container)',
    hint: 'Phần tử bao quanh bảng hoặc danh sách nhiệm vụ.',
  },
  {
    key: 'taskRow',
    label: 'Dòng nhiệm vụ (task_row)',
    hint: 'Mỗi phần tử khớp selector này tương ứng 1 nhiệm vụ.',
  },
  {
    key: 'title',
    label: 'Tiêu đề nhiệm vụ (title)',
    hint: 'Selector con bên trong mỗi dòng để lấy tên nhiệm vụ.',
  },
  {
    key: 'category',
    label: 'Danh mục (category)',
    hint: 'Cột nhóm nhiệm vụ (VD: Sign Up, Social Media, App Install).',
  },
  {
    key: 'payout',
    label: 'Tiền thưởng USD (payout)',
    hint: 'Chuỗi số tiền (tự chuẩn hóa $0.450 -> 0.45).',
  },
  {
    key: 'approvalRate',
    label: 'Tỷ lệ duyệt (approval_rate)',
    hint: 'Tỷ lệ phần trăm chấp thuận từ nhà quảng cáo.',
  },
  {
    key: 'remaining',
    label: 'Số lượt còn lại (remaining)',
    hint: 'Số suất thực hiện còn trống của nhiệm vụ.',
  },
  {
    key: 'link',
    label: 'Liên kết chi tiết (link)',
    hint: 'Thẻ <a> chứa thuộc tính href dẫn tới chi tiết nhiệm vụ.',
  },
  {
    key: 'nextPageButton',
    label: 'Nút chuyển trang kế tiếp (next_page_button)',
    hint: 'Nút phân trang DataTables để Selenium tự động nhấn qua trang sau.',
  },
];

export function ConfigPanel({
  config,
  errors,
  onChangeConfig,
  onResetDefaults,
}: ConfigPanelProps) {
  const updateField = <K extends keyof ScraperConfig>(
    key: K,
    value: ScraperConfig[K],
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const updateSelector = (key: keyof SelectorConfig, value: string) => {
    onChangeConfig({
      ...config,
      selectors: {
        ...config.selectors,
        [key]: value,
      },
    });
  };

  const errorCount = Object.keys(errors).length;

  return (
    <section aria-label="Cấu hình dự án Selenium" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cấu hình Python &amp; Selenium
          </h1>
          <p className="text-sm text-slate-600">
            Mọi thay đổi được đồng bộ trực tiếp vào <code className="font-mono text-xs text-slate-800">config.py</code>,{' '}
            <code className="font-mono text-xs text-slate-800">driver_factory.py</code> và{' '}
            <code className="font-mono text-xs text-slate-800">requirements.txt</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Khôi phục mặc định</span>
        </button>
      </div>

      {errorCount > 0 && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800"
        >
          Có <strong className="tabular-nums">{errorCount}</strong> trường cấu hình cần điều chỉnh trước khi chạy mã nguồn Python.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
        {/* Section 1: Browser & Authentication */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Trình duyệt &amp; Xác thực
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Chọn thư viện điều khiển Chrome và cách giữ trạng thái đăng nhập TimeBucks qua nhiều phiên quét.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label
                htmlFor="cfg-target-url"
                className="block text-xs font-medium text-slate-700"
              >
                URL trang nhiệm vụ mục tiêu
              </label>
              <input
                id="cfg-target-url"
                type="url"
                value={config.targetUrl}
                onChange={(e) => updateField('targetUrl', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
              {errors.targetUrl && (
                <p className="text-xs text-red-700">{errors.targetUrl}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-driver-engine"
                className="block text-xs font-medium text-slate-700"
              >
                Thư viện ChromeDriver
              </label>
              <select
                id="cfg-driver-engine"
                value={config.driverEngine}
                onChange={(e) =>
                  updateField('driverEngine', e.target.value as DriverEngine)
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="selenium">
                  Selenium 4 + webdriver-manager (Chuẩn)
                </option>
                <option value="undetected_chromedriver">
                  undetected-chromedriver (Giảm chặn Cloudflare)
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-auth-mode"
                className="block text-xs font-medium text-slate-700"
              >
                Phương thức đăng nhập
              </label>
              <select
                id="cfg-auth-mode"
                value={config.authMode}
                onChange={(e) =>
                  updateField('authMode', e.target.value as AuthMode)
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="chrome_profile">
                  Chrome Profile cục bộ (Khuyên dùng)
                </option>
                <option value="manual_login">
                  Đăng nhập thủ công &amp; lưu cookies.json
                </option>
                <option value="cookies">
                  Tự động nạp từ tệp cookies.json
                </option>
              </select>
            </div>

            {config.authMode === 'chrome_profile' ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="cfg-profile-dir"
                  className="block text-xs font-medium text-slate-700"
                >
                  Thư mục lưu Chrome Profile
                </label>
                <input
                  id="cfg-profile-dir"
                  type="text"
                  value={config.chromeProfileDir}
                  onChange={(e) => updateField('chromeProfileDir', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="cfg-cookies-file"
                  className="block text-xs font-medium text-slate-700"
                >
                  Đường dẫn tệp Cookie JSON
                </label>
                <input
                  id="cfg-cookies-file"
                  type="text"
                  value={config.cookiesFile}
                  onChange={(e) => updateField('cookiesFile', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            )}

            <div className="flex items-center pt-5">
              <label
                htmlFor="cfg-headless"
                className="inline-flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer"
              >
                <input
                  id="cfg-headless"
                  type="checkbox"
                  checked={config.headless}
                  onChange={(e) => updateField('headless', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <span>
                  Chạy ẩn trình duyệt (Headless)
                  <span className="block text-xs text-slate-500">
                    Nên tắt ở lần đầu để đăng nhập và vượt Cloudflare.
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 2: Crawling Limits, Filtering & Export */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Phân trang, Bộ lọc &amp; Xuất dữ liệu
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Kiểm soát tốc độ quét để tránh bị giới hạn truy cập, lọc mức thưởng tối thiểu và chọn định dạng tệp xuất.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="cfg-max-pages"
                className="block text-xs font-medium text-slate-700"
              >
                Số trang tối đa
              </label>
              <input
                id="cfg-max-pages"
                type="number"
                min={1}
                max={100}
                value={config.maxPages}
                onChange={(e) =>
                  updateField('maxPages', Number.parseInt(e.target.value, 10) || 1)
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {errors.maxPages && (
                <p className="text-xs text-red-700">{errors.maxPages}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-wait-timeout"
                className="block text-xs font-medium text-slate-700"
              >
                WebDriverWait (giây)
              </label>
              <input
                id="cfg-wait-timeout"
                type="number"
                min={5}
                max={120}
                value={config.waitTimeoutSec}
                onChange={(e) =>
                  updateField(
                    'waitTimeoutSec',
                    Number.parseInt(e.target.value, 10) || 20,
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {errors.waitTimeoutSec && (
                <p className="text-xs text-red-700">{errors.waitTimeoutSec}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-min-payout"
                className="block text-xs font-medium text-slate-700"
              >
                Tiền thưởng tối thiểu (USD)
              </label>
              <input
                id="cfg-min-payout"
                type="number"
                min={0}
                step={0.01}
                value={config.minPayoutUsd}
                onChange={(e) =>
                  updateField(
                    'minPayoutUsd',
                    Number.parseFloat(e.target.value) || 0,
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {errors.minPayoutUsd && (
                <p className="text-xs text-red-700">{errors.minPayoutUsd}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-delay-min"
                className="block text-xs font-medium text-slate-700"
              >
                Nghỉ giữa trang tối thiểu (giây)
              </label>
              <input
                id="cfg-delay-min"
                type="number"
                min={0.5}
                step={0.5}
                value={config.pageDelayMinSec}
                onChange={(e) =>
                  updateField(
                    'pageDelayMinSec',
                    Number.parseFloat(e.target.value) || 1,
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-delay-max"
                className="block text-xs font-medium text-slate-700"
              >
                Nghỉ giữa trang tối đa (giây)
              </label>
              <input
                id="cfg-delay-max"
                type="number"
                min={0.5}
                step={0.5}
                value={config.pageDelayMaxSec}
                onChange={(e) =>
                  updateField(
                    'pageDelayMaxSec',
                    Number.parseFloat(e.target.value) || 2,
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              {errors.pageDelayMaxSec && (
                <p className="text-xs text-red-700">{errors.pageDelayMaxSec}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cfg-export-format"
                className="block text-xs font-medium text-slate-700"
              >
                Định dạng tệp xuất
              </label>
              <select
                id="cfg-export-format"
                value={config.exportFormat}
                onChange={(e) =>
                  updateField('exportFormat', e.target.value as ExportFormat)
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="both">Cả JSON và CSV (Khuyên dùng)</option>
                <option value="json">Chỉ JSON</option>
                <option value="csv">Chỉ CSV (UTF-8 BOM cho Excel)</option>
                <option value="excel">Excel (.xlsx qua pandas + openpyxl)</option>
              </select>
            </div>

            <div className="sm:col-span-3 flex flex-wrap gap-6 pt-2">
              <label
                htmlFor="cfg-autoscroll"
                className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer"
              >
                <input
                  id="cfg-autoscroll"
                  type="checkbox"
                  checked={config.autoScroll}
                  onChange={(e) => updateField('autoScroll', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <span>Tự động cuộn trang để kích hoạt tải thêm (lazy-load)</span>
              </label>

              <label
                htmlFor="cfg-save-debug-html"
                className="inline-flex items-center gap-2 text-sm text-slate-800 cursor-pointer"
              >
                <input
                  id="cfg-save-debug-html"
                  type="checkbox"
                  checked={config.saveDebugHtml}
                  onChange={(e) =>
                    updateField('saveDebugHtml', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <span>Lưu bản chụp HTML gỡ lỗi vào output/debug_html</span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 3: CSS Selectors */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Bộ CSS Selector TimeBucks
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Hỗ trợ nhiều selector dự phòng phân tách bằng dấu phẩy. Thay đổi tại đây đồng bộ trực tiếp sang tab Kiểm thử HTML và tệp <code className="font-mono text-slate-700">config.py</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {SELECTOR_FIELDS.map((field) => {
              const fieldError =
                field.key === 'taskRow'
                  ? errors.taskRow
                  : field.key === 'title'
                    ? errors.title
                    : undefined;
              return (
                <div key={field.key} className="space-y-1.5">
                  <label
                    htmlFor={`sel-${field.key}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`sel-${field.key}`}
                    type="text"
                    value={config.selectors[field.key]}
                    onChange={(e) => updateSelector(field.key, e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                  {fieldError ? (
                    <p className="text-xs text-red-700">{fieldError}</p>
                  ) : (
                    <p className="text-[11px] text-slate-500">{field.hint}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
