import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SCRAPER_CONFIG } from './defaults';
import { generatePythonProject } from './pythonGenerator';
import {
  exportTasksToCsv,
  exportTasksToJson,
  filterAndSortTasks,
  parseApprovalRate,
  parsePayoutAmount,
  resolveTaskUrl,
} from './htmlParser';
import { buildZipArchive, crc32 } from './zipBuilder';
import { validateScraperConfig } from './configStorage';
import type { ParsedTask } from '../types/scraper';

test('generatePythonProject produces all 9 expected project files including git_pusher.py', () => {
  const files = generatePythonProject(DEFAULT_SCRAPER_CONFIG);
  const paths = files.map((f) => f.path);
  assert.deepEqual(paths, [
    'main.py',
    'config.py',
    'driver_factory.py',
    'auth.py',
    'scraper.py',
    'exporter.py',
    'git_pusher.py',
    'requirements.txt',
    'README.md',
  ]);

  const configPy = files.find((f) => f.path === 'config.py')!;
  assert.match(
    configPy.content,
    /target_url: str = "https:\/\/timebucks\.com\/publishers\/index\.php\?pg=earn&tab=tasks_tasks"/,
  );
  assert.match(configPy.content, /auth_mode: str = "chrome_profile"/);

  const mainPy = files.find((f) => f.path === 'main.py')!;
  assert.match(mainPy.content, /--push-git/);

  const authPy = files.find((f) => f.path === 'auth.py')!;
  assert.match(authPy.content, /TIMEBUCKS_COOKIES_JSON/);
});

test('generatePythonProject switches engine, auth mode, and export dependencies accurately', () => {
  const custom = {
    ...DEFAULT_SCRAPER_CONFIG,
    driverEngine: 'undetected_chromedriver' as const,
    authMode: 'cookies' as const,
    exportFormat: 'excel' as const,
    minPayoutUsd: 0.35,
    maxPages: 12,
  };
  const files = generatePythonProject(custom);

  const driverPy = files.find((f) => f.path === 'driver_factory.py')!;
  assert.match(driverPy.content, /import undetected_chromedriver as uc/);

  const reqTxt = files.find((f) => f.path === 'requirements.txt')!;
  assert.match(reqTxt.content, /undetected-chromedriver/);
  assert.match(reqTxt.content, /openpyxl/);
  assert.match(reqTxt.content, /pandas/);

  const configPy = files.find((f) => f.path === 'config.py')!;
  assert.match(configPy.content, /auth_mode: str = "cookies"/);
  assert.match(configPy.content, /min_payout_usd: float = 0\.35/);
  assert.match(configPy.content, /max_pages: int = 12/);
});

test('parsePayoutAmount and parseApprovalRate normalize real-world TimeBucks strings', () => {
  assert.equal(parsePayoutAmount('$0.450'), 0.45);
  assert.equal(parsePayoutAmount('USD 1,250.50'), 1250.5);
  assert.equal(parsePayoutAmount('No reward'), 0);

  assert.equal(parseApprovalRate('98%'), 98);
  assert.equal(parseApprovalRate('94.5 % approved'), 94.5);
  assert.equal(parseApprovalRate('N/A'), null);

  assert.equal(
    resolveTaskUrl('/publishers/index.php?pg=earn&tab=tasks_view&id=90412'),
    'https://timebucks.com/publishers/index.php?pg=earn&tab=tasks_view&id=90412',
  );
});

test('filterAndSortTasks filters by query, category, minPayout and sorts reliably', () => {
  const sample: ParsedTask[] = [
    {
      id: '1',
      title: 'Follow Instagram Creator',
      category: 'Social Media',
      payoutUsd: 0.085,
      payoutRaw: '$0.085',
      approvalRate: 95,
      approvalRaw: '95%',
      remaining: '310 left',
      url: 'https://timebucks.com/task/1',
    },
    {
      id: '2',
      title: 'Install Finance App',
      category: 'App Install',
      payoutUsd: 1.25,
      payoutRaw: '$1.250',
      approvalRate: 91,
      approvalRaw: '91%',
      remaining: '38 left',
      url: 'https://timebucks.com/task/2',
    },
    {
      id: '3',
      title: 'Sign Up CloudNotes',
      category: 'Sign Up',
      payoutUsd: 0.45,
      payoutRaw: '$0.450',
      approvalRate: 98,
      approvalRaw: '98%',
      remaining: '142 left',
      url: 'https://timebucks.com/task/3',
    },
  ];

  const highPay = filterAndSortTasks(sample, {
    query: '',
    category: 'all',
    minPayout: 0.2,
    sortBy: 'payout_desc',
  });
  assert.deepEqual(
    highPay.map((t) => t.id),
    ['2', '3'],
  );

  const byApproval = filterAndSortTasks(sample, {
    query: '',
    category: 'all',
    minPayout: 0,
    sortBy: 'approval_desc',
  });
  assert.equal(byApproval[0].id, '3');

  const searchResult = filterAndSortTasks(sample, {
    query: 'instagram',
    category: 'all',
    minPayout: 0,
    sortBy: 'payout_desc',
  });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].id, '1');
});

test('exportTasksToCsv escapes commas and quotes with UTF-8 BOM', () => {
  const csv = exportTasksToCsv([
    {
      id: 'tb-1',
      title: 'Task "Alpha", Part 1',
      category: 'Sign Up',
      payoutUsd: 0.5,
      payoutRaw: '$0.500',
      approvalRate: 97,
      approvalRaw: '97%',
      remaining: '10 left',
      url: 'https://timebucks.com/t/1',
    },
  ]);

  assert.ok(csv.startsWith('\uFEFFtask_id,title,category,'));
  assert.ok(csv.includes('"Task ""Alpha"", Part 1"'));

  const json = exportTasksToJson([]);
  assert.equal(json, '[]');
});

test('validateScraperConfig catches empty URL, invalid delay range, and blank selectors', () => {
  const validErrors = validateScraperConfig(DEFAULT_SCRAPER_CONFIG);
  assert.deepEqual(validErrors, {});

  const badErrors = validateScraperConfig({
    ...DEFAULT_SCRAPER_CONFIG,
    targetUrl: 'not-a-url',
    pageDelayMinSec: 5,
    pageDelayMaxSec: 2,
    selectors: {
      ...DEFAULT_SCRAPER_CONFIG.selectors,
      taskRow: '   ',
    },
  });
  assert.ok(badErrors.targetUrl);
  assert.ok(badErrors.pageDelayMaxSec);
  assert.ok(badErrors.taskRow);
});

test('buildZipArchive produces a valid PKZIP buffer with local, central, and EOCD signatures', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);

  const files = generatePythonProject(DEFAULT_SCRAPER_CONFIG).map((f) => ({
    path: f.path,
    content: f.content,
  }));
  const bytes = buildZipArchive(files, 'timebucks_scraper');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Starts with PK\x03\x04 local file header
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // Ends with 22-byte EOCD signature PK\x05\x06
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  // Entry count matches 9 files
  assert.equal(view.getUint16(bytes.length - 12, true), 9);
});
