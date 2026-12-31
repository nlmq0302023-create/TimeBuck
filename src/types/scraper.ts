export type AuthMode = 'chrome_profile' | 'manual_login' | 'cookies';
export type DriverEngine = 'selenium' | 'undetected_chromedriver';
export type ExportFormat = 'json' | 'csv' | 'both' | 'excel';
export type WorkspaceTab = 'code' | 'config' | 'tester' | 'guide';

export interface SelectorConfig {
  tableContainer: string;
  taskRow: string;
  title: string;
  category: string;
  payout: string;
  approvalRate: string;
  remaining: string;
  link: string;
  nextPageButton: string;
}

export interface ScraperConfig {
  targetUrl: string;
  driverEngine: DriverEngine;
  authMode: AuthMode;
  headless: boolean;
  chromeProfileDir: string;
  cookiesFile: string;
  waitTimeoutSec: number;
  pageDelayMinSec: number;
  pageDelayMaxSec: number;
  maxPages: number;
  autoScroll: boolean;
  minPayoutUsd: number;
  exportFormat: ExportFormat;
  outputDir: string;
  saveDebugHtml: boolean;
  selectors: SelectorConfig;
}

export interface GeneratedFile {
  path: string;
  language: 'python' | 'text' | 'markdown';
  description: string;
  content: string;
}

export interface ParsedTask {
  id: string;
  title: string;
  category: string;
  payoutUsd: number;
  payoutRaw: string;
  approvalRate: number | null;
  approvalRaw: string;
  remaining: string;
  url: string;
}

export interface TaskFilterState {
  query: string;
  category: string;
  minPayout: number;
  sortBy: 'payout_desc' | 'payout_asc' | 'approval_desc' | 'title_asc';
}
