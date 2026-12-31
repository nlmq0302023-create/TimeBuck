import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileText, SlidersHorizontal } from 'lucide-react';
import type { GeneratedFile, ScraperConfig, WorkspaceTab } from '../types/scraper';
import { tokenizeLine, type TokenKind } from '../lib/pythonHighlighter';

interface CodeWorkspaceProps {
  files: GeneratedFile[];
  config: ScraperConfig;
  selectedFilePath: string;
  onSelectFile: (path: string) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: 'text-slate-100',
  keyword: 'text-sky-300 font-medium',
  string: 'text-emerald-300',
  comment: 'text-slate-400 italic',
  number: 'text-amber-300',
  decorator: 'text-indigo-300',
  builtin: 'text-cyan-200',
};

function authModeLabel(mode: ScraperConfig['authMode']): string {
  switch (mode) {
    case 'chrome_profile':
      return 'Chrome Profile cục bộ';
    case 'cookies':
      return 'Nạp cookies.json';
    case 'manual_login':
      return 'Đăng nhập thủ công';
  }
}

export function CodeWorkspace({
  files,
  config,
  selectedFilePath,
  onSelectFile,
  onNavigateTab,
}: CodeWorkspaceProps) {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedFilePath) ?? files[0],
    [files, selectedFilePath],
  );

  const codeLines = useMemo(() => activeFile.content.split('\n'), [activeFile.content]);

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  const handleDownloadSingleFile = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.path;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const totalLines = useMemo(
    () => files.reduce((sum, file) => sum + file.content.split('\n').length, 0),
    [files],
  );

  return (
    <section aria-label="Không gian mã nguồn Python Selenium" className="space-y-6">
      {/* Compact studio header with real active configuration summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Dự án Python &amp; Selenium thu thập nhiệm vụ TimeBucks
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-x-2.5 gap-y-1 text-sm text-slate-600">
            <span className="font-mono text-xs text-slate-700 truncate max-w-full">
              {config.targetUrl}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span className="text-xs sm:text-sm tabular-nums whitespace-nowrap text-slate-500 sm:text-slate-600">
              {files.length} tệp mã nguồn · {totalLines} dòng
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600 shrink-0">
          <span>
            Trình điều khiển:{' '}
            <strong className="font-medium text-slate-900">
              {config.driverEngine === 'undetected_chromedriver'
                ? 'undetected-chromedriver'
                : 'Selenium 4'}
            </strong>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300">
            ·
          </span>
          <span>
            Xác thực:{' '}
            <strong className="font-medium text-slate-900">
              {authModeLabel(config.authMode)}
            </strong>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-slate-300">
            ·
          </span>
          <span className="tabular-nums">
            Lọc tối thiểu:{' '}
            <strong className="font-mono font-medium text-emerald-700">
              ${config.minPayoutUsd.toFixed(3)}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('config')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tùy chỉnh</span>
          </button>
        </div>
      </div>

      {/* Main single-elevation workspace: File tree sidebar + Code pane */}
      <div className="grid grid-cols-1 lg:grid-cols-[268px_minmax(0,1fr)] bg-white border border-slate-200 rounded-lg overflow-hidden">
        {/* Sidebar file explorer */}
        <aside
          aria-label="Danh sách tệp dự án Python"
          className="border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70"
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              timebucks_selenium_scraper/
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {files.length} tệp
            </span>
          </div>

          <ul className="grid grid-cols-2 gap-1 p-2 lg:block lg:p-0 lg:py-1.5">
            {files.map((file) => {
              const isSelected = file.path === activeFile.path;
              const lineCount = file.content.split('\n').length;
              const Icon = file.language === 'python' ? FileCode2 : FileText;

              return (
                <li key={file.path} className="min-w-0">
                  <button
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => onSelectFile(file.path)}
                    className={`w-full text-left px-3 py-2 lg:px-4 lg:py-2.5 rounded-md lg:rounded-none flex items-center justify-between gap-2 lg:gap-3 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700 ${
                      isSelected
                        ? 'bg-blue-50/90 text-blue-800 font-medium'
                        : 'text-slate-700 hover:bg-slate-100/80'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0 ${
                          isSelected ? 'text-blue-700' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs lg:text-[13px] truncate">
                        {file.path}
                      </span>
                    </span>
                    <span className="hidden lg:inline text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {lineCount}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Active file viewer */}
        <div className="min-w-0 flex flex-col">
          {/* Code pane toolbar */}
          <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-mono font-semibold text-slate-900">
                  {activeFile.path}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {codeLines.length} dòng
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {activeFile.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyFile}
                aria-label={`Sao chép nội dung tệp ${activeFile.path}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sao chép</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadSingleFile}
                aria-label={`Tải tệp ${activeFile.path}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tải tệp</span>
              </button>
            </div>
          </div>

          {/* Code content viewport */}
          <div
            data-testid="code-viewer"
            className="bg-[#0f172a] text-slate-100 overflow-x-auto max-h-[620px] overflow-y-auto"
          >
            <pre className="p-4 sm:p-5 text-[13px] leading-6 font-mono">
              <code>
                {codeLines.map((line, index) => {
                  const tokens = tokenizeLine(line, activeFile.language);
                  return (
                    <div key={index} className="table-row hover:bg-slate-800/60">
                      <span
                        aria-hidden="true"
                        className="table-cell pr-5 text-right select-none text-slate-500 tabular-nums w-10"
                      >
                        {index + 1}
                      </span>
                      <span className="table-cell whitespace-pre">
                        {tokens.map((tok, tIdx) => (
                          <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                            {tok.text}
                          </span>
                        ))}
                        {line.length === 0 ? '\n' : ''}
                      </span>
                    </div>
                  );
                })}
              </code>
            </pre>
          </div>
        </div>
      </div>

      {/* Concise 3-column workflow summary below workspace */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">
            01. Giữ phiên đăng nhập &amp; vượt Cloudflare
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tệp <code className="text-xs font-mono text-slate-800">auth.py</code> tự nhận diện trang đăng nhập hoặc màn hình chờ Cloudflare, tạm dừng để bạn xác minh một lần rồi tái sử dụng Chrome Profile cho mọi lần chạy sau.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">
            02. Tránh lỗi StaleElement trên DataTables
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            <code className="text-xs font-mono text-slate-800">scraper.py</code> dùng <code className="text-xs font-mono text-slate-800">WebDriverWait</code> chờ bảng nhiệm vụ tải xong, sau đó phân tích HTML bằng BeautifulSoup để đọc nhanh và không gãy khi AJAX cập nhật DOM.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">
            03. Tự động lưu HTML gỡ lỗi khi đổi giao diện
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Nếu TimeBucks thay đổi cấu trúc bảng, chương trình lưu sẵn tệp HTML tại <code className="text-xs font-mono text-slate-800">{config.outputDir}/debug_html</code> để bạn dán vào mục Kiểm thử HTML và tinh chỉnh CSS selector ngay lập tức.
          </p>
        </div>
      </div>
    </section>
  );
}
