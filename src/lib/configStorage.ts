import { DEFAULT_SCRAPER_CONFIG } from './defaults';
import type { ScraperConfig } from '../types/scraper';

const STORAGE_KEY = 'timebucks_selenium_studio_config_v1';

export interface ConfigValidationErrors {
  targetUrl?: string;
  waitTimeoutSec?: string;
  maxPages?: string;
  pageDelayMaxSec?: string;
  minPayoutUsd?: string;
  taskRow?: string;
  title?: string;
}

export function validateScraperConfig(config: ScraperConfig): ConfigValidationErrors {
  const errors: ConfigValidationErrors = {};

  const urlTrimmed = config.targetUrl.trim();
  if (!urlTrimmed) {
    errors.targetUrl = 'URL trang nhiệm vụ không được để trống.';
  } else {
    try {
      const parsed = new URL(urlTrimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.targetUrl = 'URL phải bắt đầu bằng http:// hoặc https://.';
      }
    } catch {
      errors.targetUrl = 'URL không đúng định dạng hợp lệ.';
    }
  }

  if (!Number.isFinite(config.waitTimeoutSec) || config.waitTimeoutSec < 5 || config.waitTimeoutSec > 120) {
    errors.waitTimeoutSec = 'Thời gian chờ nên nằm trong khoảng 5–120 giây.';
  }

  if (!Number.isFinite(config.maxPages) || config.maxPages < 1 || config.maxPages > 100) {
    errors.maxPages = 'Số trang tối đa phải từ 1 đến 100.';
  }

  if (config.pageDelayMaxSec < config.pageDelayMinSec) {
    errors.pageDelayMaxSec = 'Độ trễ tối đa phải lớn hơn hoặc bằng độ trễ tối thiểu.';
  }

  if (!Number.isFinite(config.minPayoutUsd) || config.minPayoutUsd < 0) {
    errors.minPayoutUsd = 'Mức thưởng tối thiểu không được âm.';
  }

  if (!config.selectors.taskRow.trim()) {
    errors.taskRow = 'Selector dòng nhiệm vụ không được để trống.';
  }

  if (!config.selectors.title.trim()) {
    errors.title = 'Selector tiêu đề nhiệm vụ không được để trống.';
  }

  return errors;
}

export function loadStoredConfig(): ScraperConfig {
  if (typeof window === 'undefined') return DEFAULT_SCRAPER_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SCRAPER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ScraperConfig>;
    return {
      ...DEFAULT_SCRAPER_CONFIG,
      ...parsed,
      selectors: {
        ...DEFAULT_SCRAPER_CONFIG.selectors,
        ...(parsed.selectors ?? {}),
      },
    };
  } catch {
    return DEFAULT_SCRAPER_CONFIG;
  }
}

export function saveStoredConfig(config: ScraperConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}
