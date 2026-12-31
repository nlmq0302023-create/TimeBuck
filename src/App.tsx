import { useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CodeWorkspace } from './components/CodeWorkspace';
import { ConfigPanel } from './components/ConfigPanel';
import { HtmlTesterPanel } from './components/HtmlTesterPanel';
import { SetupGuidePanel } from './components/SetupGuidePanel';
import { DEFAULT_SCRAPER_CONFIG, SAMPLE_TIMEBUCKS_HTML } from './lib/defaults';
import { generatePythonProject } from './lib/pythonGenerator';
import { buildZipArchive } from './lib/zipBuilder';
import {
  loadStoredConfig,
  saveStoredConfig,
  validateScraperConfig,
} from './lib/configStorage';
import type { ScraperConfig, WorkspaceTab } from './types/scraper';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('code');
  const [config, setConfig] = useState<ScraperConfig>(() => loadStoredConfig());
  const [selectedFilePath, setSelectedFilePath] = useState<string>('scraper.py');
  const [htmlInput, setHtmlInput] = useState<string>(SAMPLE_TIMEBUCKS_HTML);
  const [zipDownloaded, setZipDownloaded] = useState<boolean>(false);

  useEffect(() => {
    saveStoredConfig(config);
  }, [config]);

  const validationErrors = useMemo(
    () => validateScraperConfig(config),
    [config],
  );

  const generatedFiles = useMemo(
    () => generatePythonProject(config),
    [config],
  );

  const handleDownloadZip = () => {
    const zipBytes = buildZipArchive(
      generatedFiles.map((file) => ({ path: file.path, content: file.content })),
      'timebucks_selenium_scraper',
    );
    const blob = new Blob([zipBytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'timebucks_selenium_scraper.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setZipDownloaded(true);
    window.setTimeout(() => setZipDownloaded(false), 2200);
  };

  const handleResetDefaults = () => {
    setConfig(DEFAULT_SCRAPER_CONFIG);
  };

  const handleUpdateRowSelector = (selector: string) => {
    setConfig((prev) => ({
      ...prev,
      selectors: {
        ...prev.selectors,
        taskRow: selector,
      },
    }));
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadZip={handleDownloadZip}
        zipDownloaded={zipDownloaded}
      />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'code' && (
          <CodeWorkspace
            files={generatedFiles}
            config={config}
            selectedFilePath={selectedFilePath}
            onSelectFile={setSelectedFilePath}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === 'config' && (
          <ConfigPanel
            config={config}
            errors={validationErrors}
            onChangeConfig={setConfig}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'tester' && (
          <HtmlTesterPanel
            config={config}
            htmlInput={htmlInput}
            onChangeHtmlInput={setHtmlInput}
            onUpdateRowSelector={handleUpdateRowSelector}
          />
        )}

        {activeTab === 'guide' && <SetupGuidePanel config={config} />}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            TimeBucks Selenium Scraper Studio · Python 3.10+ · Selenium 4 · BeautifulSoup4
          </span>
          <span>
            Tôn trọng giới hạn tốc độ truy cập và điều khoản sử dụng của TimeBucks khi tự động hóa.
          </span>
        </div>
      </footer>
    </div>
  );
}
