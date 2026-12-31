import type { ParsedTask, SelectorConfig, TaskFilterState } from '../types/scraper';

export interface ParseResult {
  tasks: ParsedTask[];
  matchedRows: number;
  error: string | null;
}

export function parsePayoutAmount(rawText: string): number {
  const cleaned = rawText.replace(/,/g, '').trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 0;
  const num = Number.parseFloat(match[1]);
  return Number.isFinite(num) ? Math.round(num * 10000) / 10000 : 0;
}

export function parseApprovalRate(rawText: string): number | null {
  const match = rawText.match(/(\d+(?:\.\d+)?)\s*%/);
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
}

export function resolveTaskUrl(href: string, baseUrl = 'https://timebucks.com'): string {
  const trimmed = href.trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return trimmed;
  }
}

function safeQueryText(row: Element, selector: string): string {
  if (!selector.trim()) return '';
  const el = row.querySelector(selector);
  return el ? (el.textContent ?? '').replace(/\s+/g, ' ').trim() : '';
}

function safeQueryHref(row: Element, selector: string): string {
  if (!selector.trim()) return '';
  const el = row.querySelector(selector);
  if (!el) return '';
  return el.getAttribute('href') ?? '';
}

export function parseTasksFromHtml(
  html: string,
  selectors: SelectorConfig,
  baseUrl = 'https://timebucks.com',
): ParseResult {
  const trimmedHtml = html.trim();
  if (!trimmedHtml) {
    return { tasks: [], matchedRows: 0, error: null };
  }

  if (typeof DOMParser === 'undefined') {
    return {
      tasks: [],
      matchedRows: 0,
      error: 'Trình phân tích DOM không khả dụng trong môi trường hiện tại.',
    };
  }

  if (!selectors.taskRow.trim()) {
    return {
      tasks: [],
      matchedRows: 0,
      error: 'CSS selector cho dòng nhiệm vụ (taskRow) không được để trống.',
    };
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmedHtml, 'text/html');
    const rows = Array.from(doc.querySelectorAll(selectors.taskRow));
    const tasks: ParsedTask[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const title = safeQueryText(row, selectors.title);
      if (!title) continue;

      const category = safeQueryText(row, selectors.category) || 'Chưa phân loại';
      const payoutRaw = safeQueryText(row, selectors.payout) || '$0.000';
      const payoutUsd = parsePayoutAmount(payoutRaw);
      const approvalRaw = safeQueryText(row, selectors.approvalRate);
      const approvalRate = parseApprovalRate(approvalRaw);
      const remaining = safeQueryText(row, selectors.remaining) || '—';
      const url = resolveTaskUrl(safeQueryHref(row, selectors.link), baseUrl);

      const dedupeKey = `${title.toLowerCase()}::${url}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const id =
        row.getAttribute('data-task-id')?.trim() ||
        row.getAttribute('id')?.trim() ||
        `task-${i + 1}`;

      tasks.push({
        id,
        title,
        category,
        payoutUsd,
        payoutRaw,
        approvalRate,
        approvalRaw,
        remaining,
        url,
      });
    }

    return { tasks, matchedRows: rows.length, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'CSS selector không hợp lệ.';
    return {
      tasks: [],
      matchedRows: 0,
      error: `CSS selector không hợp lệ: ${message}`,
    };
  }
}

export function filterAndSortTasks(
  tasks: ParsedTask[],
  filter: TaskFilterState,
): ParsedTask[] {
  const query = filter.query.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (filter.category !== 'all' && task.category !== filter.category) {
      return false;
    }
    if (task.payoutUsd < filter.minPayout) {
      return false;
    }
    if (query) {
      const haystack = `${task.title} ${task.category} ${task.id}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filter.sortBy) {
      case 'payout_desc':
        return b.payoutUsd - a.payoutUsd || a.title.localeCompare(b.title);
      case 'payout_asc':
        return a.payoutUsd - b.payoutUsd || a.title.localeCompare(b.title);
      case 'approval_desc':
        return (b.approvalRate ?? -1) - (a.approvalRate ?? -1) || b.payoutUsd - a.payoutUsd;
      case 'title_asc':
        return a.title.localeCompare(b.title);
    }
  });
}

function escapeCsvCell(value: string | number | null): string {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportTasksToCsv(tasks: ParsedTask[]): string {
  const header = [
    'task_id',
    'title',
    'category',
    'payout_usd',
    'payout_raw',
    'approval_rate',
    'remaining',
    'url',
  ];
  const lines = [header.join(',')];
  for (const task of tasks) {
    lines.push(
      [
        escapeCsvCell(task.id),
        escapeCsvCell(task.title),
        escapeCsvCell(task.category),
        escapeCsvCell(task.payoutUsd.toFixed(3)),
        escapeCsvCell(task.payoutRaw),
        escapeCsvCell(task.approvalRate !== null ? `${task.approvalRate}%` : ''),
        escapeCsvCell(task.remaining),
        escapeCsvCell(task.url),
      ].join(','),
    );
  }
  // UTF-8 BOM for clean Vietnamese display in Excel
  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportTasksToJson(tasks: ParsedTask[]): string {
  return JSON.stringify(tasks, null, 2);
}
