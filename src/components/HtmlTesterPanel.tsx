import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  Search,
  Trash2,
} from 'lucide-react';
import type { ScraperConfig, TaskFilterState } from '../types/scraper';
import { SAMPLE_TIMEBUCKS_HTML } from '../lib/defaults';
import {
  exportTasksToCsv,
  exportTasksToJson,
  filterAndSortTasks,
  parseTasksFromHtml,
} from '../lib/htmlParser';

interface HtmlTesterPanelProps {
  config: ScraperConfig;
  htmlInput: string;
  onChangeHtmlInput: (html: string) => void;
  onUpdateRowSelector: (selector: string) => void;
}

export function HtmlTesterPanel({
  config,
  htmlInput,
  onChangeHtmlInput,
  onUpdateRowSelector,
}: HtmlTesterPanelProps) {
  const [filter, setFilter] = useState<TaskFilterState>({
    query: '',
    category: 'all',
    minPayout: 0,
    sortBy: 'payout_desc',
  });
  const [copiedJson, setCopiedJson] = useState(false);

  const parseResult = useMemo(
    () => parseTasksFromHtml(htmlInput, config.selectors),
    [htmlInput, config.selectors],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const task of parseResult.tasks) {
      set.add(task.category);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [parseResult.tasks]);

  const visibleTasks = useMemo(
    () => filterAndSortTasks(parseResult.tasks, filter),
    [parseResult.tasks, filter],
  );

  const metrics = useMemo(() => {
    if (visibleTasks.length === 0) {
      return { count: 0, totalUsd: 0, avgUsd: 0, maxUsd: 0 };
    }
    const totalUsd = visibleTasks.reduce((sum, t) => sum + t.payoutUsd, 0);
    const maxUsd = Math.max(...visibleTasks.map((t) => t.payoutUsd));
    return {
      count: visibleTasks.length,
      totalUsd,
      avgUsd: totalUsd / visibleTasks.length,
      maxUsd,
    };
  }, [visibleTasks]);

  const handleDownloadCsv = () => {
    if (visibleTasks.length === 0) return;
    const csv = exportTasksToCsv(visibleTasks);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'timebucks_tasks_preview.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    if (visibleTasks.length === 0) return;
    try {
      await navigator.clipboard.writeText(exportTasksToJson(visibleTasks));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const hasActiveFilters =
    filter.query.trim().length > 0 ||
    filter.category !== 'all' ||
    filter.minPayout > 0;

  const handleLoadSample = () => {
    onChangeHtmlInput(SAMPLE_TIMEBUCKS_HTML);
    setFilter({
      query: '',
      category: 'all',
      minPayout: 0,
      sortBy: 'payout_desc',
    });
  };

  return (
    <section aria-label="Kiểm thử HTML và CSS Selector TimeBucks" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kiểm thử HTML &amp; CSS Selector
          </h1>
          <p className="text-sm text-slate-600">
            Dán mã nguồn HTML từ trang TimeBucks (<code className="font-mono text-xs text-slate-800">debug_html/tasks_page_1.html</code> hoặc DevTools) để kiểm tra bộ selector trước khi chạy Selenium hàng loạt.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyJson}
            disabled={visibleTasks.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            {copiedJson ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span className="text-emerald-700">Đã sao chép JSON</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sao chép JSON</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={visibleTasks.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Xuất CSV</span>
          </button>
        </div>
      </div>

      {/* Summary metric row (flat hairline grid, tabular numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Nhiệm vụ khớp</div>
          <div
            data-testid="metric-task-count"
            className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900"
          >
            {metrics.count}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Tổng giá trị hiển thị</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700">
            ${metrics.totalUsd.toFixed(3)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Thưởng trung bình</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            ${metrics.avgUsd.toFixed(3)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Mức thưởng cao nhất</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-slate-900">
            ${metrics.maxUsd.toFixed(3)}
          </div>
        </div>
      </div>

      {/* Main 2-column sandbox: Left HTML + Selector input, Right Extracted Data Table */}
      <div className="grid grid-cols-1 xl:grid-cols-[400px_minmax(0,1fr)] gap-6 items-start">
        {/* Left: HTML input & quick taskRow selector */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <label
              htmlFor="html-source-input"
              className="text-xs font-semibold text-slate-800"
            >
              Mã HTML trang Tasks
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap"
              >
                <FileCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>HTML mẫu</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={() => onChangeHtmlInput('')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-red-700 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Xóa</span>
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="quick-row-selector"
                className="block text-xs font-medium text-slate-700"
              >
                Selector dòng nhiệm vụ (đồng bộ với config.py)
              </label>
              <input
                id="quick-row-selector"
                type="text"
                value={config.selectors.taskRow}
                onChange={(e) => onUpdateRowSelector(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <textarea
              id="html-source-input"
              value={htmlInput}
              onChange={(e) => onChangeHtmlInput(e.target.value)}
              rows={15}
              placeholder="Dán thẻ <table> hoặc toàn bộ mã HTML từ trang TimeBucks Tasks vào đây..."
              spellCheck={false}
              className="w-full p-3 text-xs font-mono leading-relaxed bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:bg-white resize-y"
            />

            {parseResult.error && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800"
              >
                {parseResult.error}
              </div>
            )}
          </div>
        </div>

        {/* Right: Extracted Tasks Data Grid */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden min-w-0">
          {/* Table filter bar */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm kiếm nhiệm vụ"
                placeholder="Tìm theo tên nhiệm vụ, danh mục hoặc mã..."
                value={filter.query}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, query: e.target.value }))
                }
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Lọc theo danh mục"
                value={filter.category}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, category: e.target.value }))
                }
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="all">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sắp xếp danh sách nhiệm vụ"
                value={filter.sortBy}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    sortBy: e.target.value as TaskFilterState['sortBy'],
                  }))
                }
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="payout_desc">Thưởng cao nhất</option>
                <option value="payout_asc">Thưởng thấp nhất</option>
                <option value="approval_desc">Tỷ lệ duyệt cao nhất</option>
                <option value="title_asc">Tên A–Z</option>
              </select>
            </div>
          </div>

          {/* States: Empty HTML, Error, Filtered Empty, or Populated Data Grid */}
          {htmlInput.trim().length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                Chưa có mã HTML để phân tích
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Dán HTML đã lưu từ trang nhiệm vụ TimeBucks vào ô bên trái hoặc nạp nhanh dữ liệu mẫu để kiểm thử bộ selector.
              </p>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
              >
                Tải HTML mẫu
              </button>
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">
                {hasActiveFilters
                  ? 'Không có nhiệm vụ nào khớp bộ lọc hiện tại'
                  : 'Không tìm thấy nhiệm vụ nào khớp với CSS selector'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {hasActiveFilters
                  ? 'Thử xóa từ khóa tìm kiếm hoặc chọn lại tất cả danh mục.'
                  : 'Kiểm tra lại selector dòng nhiệm vụ (task_row) hoặc tiêu đề (title) trong tab Cấu hình Selenium.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() =>
                    setFilter({
                      query: '',
                      category: 'all',
                      minPayout: 0,
                      sortBy: 'payout_desc',
                    })
                  }
                  className="inline-flex items-center px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th scope="col" className="py-2.5 px-4">
                      Nhiệm vụ
                    </th>
                    <th scope="col" className="py-2.5 px-3 whitespace-nowrap">
                      Danh mục
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                    >
                      Thưởng
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-3 text-right whitespace-nowrap"
                    >
                      Tỷ lệ duyệt
                    </th>
                    <th
                      scope="col"
                      className="py-2.5 px-4 text-right whitespace-nowrap"
                    >
                      Còn lại
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-sm">
                  {visibleTasks.map((task) => (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-4 max-w-[360px]">
                        <div className="font-medium text-slate-900 leading-snug">
                          {task.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">{task.id}</span>
                          {task.url && (
                            <>
                              <span aria-hidden="true">·</span>
                              <a
                                href={task.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-blue-700 hover:underline truncate max-w-[200px]"
                              >
                                <span>Mở trang nhiệm vụ</span>
                                <ExternalLink
                                  className="w-3 h-3 shrink-0"
                                  aria-hidden="true"
                                />
                              </a>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                        {task.category}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-emerald-700 whitespace-nowrap">
                        ${task.payoutUsd.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {task.approvalRate !== null ? `${task.approvalRate}%` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {task.remaining}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
