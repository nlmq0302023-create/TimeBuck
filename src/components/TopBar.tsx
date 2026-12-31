import { Download } from 'lucide-react';
import type { WorkspaceTab } from '../types/scraper';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onDownloadZip: () => void;
  zipDownloaded: boolean;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string; mobileLabel: string }> = [
  { id: 'code', label: 'Mã nguồn Python', mobileLabel: 'Mã nguồn' },
  { id: 'config', label: 'Cấu hình Selenium', mobileLabel: 'Cấu hình' },
  { id: 'tester', label: 'Kiểm thử HTML', mobileLabel: 'Kiểm thử' },
  { id: 'guide', label: 'Hướng dẫn chạy', mobileLabel: 'Hướng dẫn' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onDownloadZip,
  zipDownloaded,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('code');
          }}
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
        >
          TimeBucks Scraper
        </a>

        {/* Zone 2: 4 clean single-line nav links (desktop) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative h-14 inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 active:bg-blue-900 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{zipDownloaded ? 'Đã tải dự án .zip' : 'Tải dự án .zip'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row (stays well below 15% mobile height cap) */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden border-t border-slate-100 grid grid-cols-4 px-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`relative h-10 inline-flex items-center justify-center text-xs font-medium whitespace-nowrap transition-colors ${
                isActive ? 'text-blue-700' : 'text-slate-600'
              }`}
            >
              {item.mobileLabel}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 bg-blue-700"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
