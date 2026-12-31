import type { ScraperConfig } from '../types/scraper';

export const DEFAULT_TARGET_URL =
  'https://timebucks.com/publishers/index.php?pg=earn&tab=tasks_tasks';

export const DEFAULT_SCRAPER_CONFIG: ScraperConfig = {
  targetUrl: DEFAULT_TARGET_URL,
  driverEngine: 'selenium',
  authMode: 'chrome_profile',
  headless: false,
  chromeProfileDir: './chrome_profile',
  cookiesFile: './cookies.json',
  waitTimeoutSec: 20,
  pageDelayMinSec: 2,
  pageDelayMaxSec: 4,
  maxPages: 5,
  autoScroll: true,
  minPayoutUsd: 0.05,
  exportFormat: 'both',
  outputDir: './output',
  saveDebugHtml: true,
  selectors: {
    tableContainer: '#tasks_table, .tasks-list-table, table.dataTable',
    taskRow: 'tbody tr.task-row, tbody tr[data-task-id], .task-item',
    title: '.task-title, td.col-title a, td:nth-child(1) a',
    category: '.task-category, td.col-category, td:nth-child(2)',
    payout: '.task-payout, td.col-payout, td:nth-child(3)',
    approvalRate: '.task-approval, td.col-approval, td:nth-child(4)',
    remaining: '.task-remaining, td.col-remaining, td:nth-child(5)',
    link: 'a.task-view-btn, .task-title a, td:nth-child(1) a',
    nextPageButton: '.paginate_button.next:not(.disabled), a[rel="next"]',
  },
};

export const SAMPLE_TIMEBUCKS_HTML = `<div id="tasks_tasks" class="earn-tab-panel">
  <table id="tasks_table" class="dataTable tasks-list-table">
    <thead>
      <tr>
        <th>Task Name</th>
        <th>Category</th>
        <th>Pay</th>
        <th>Approval</th>
        <th>Available</th>
        <th>Action</th>
      </tr>
    </thead>
    <tbody>
      <tr class="task-row" data-task-id="tb-90412">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90412">
            Sign Up &amp; Verify Email on CloudNotes Workspace
          </a>
        </td>
        <td class="col-category"><span class="task-category">Sign Up</span></td>
        <td class="col-payout"><span class="task-payout">$0.450</span></td>
        <td class="col-approval"><span class="task-approval">98%</span></td>
        <td class="col-remaining"><span class="task-remaining">142 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90412">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90419">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90419">
            Follow Instagram Creator &amp; Like Latest 2 Reels
          </a>
        </td>
        <td class="col-category"><span class="task-category">Social Media</span></td>
        <td class="col-payout"><span class="task-payout">$0.085</span></td>
        <td class="col-approval"><span class="task-approval">95%</span></td>
        <td class="col-remaining"><span class="task-remaining">310 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90419">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90433">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90433">
            Install Android Finance Tracker App &amp; Reach Level 2
          </a>
        </td>
        <td class="col-category"><span class="task-category">App Install</span></td>
        <td class="col-payout"><span class="task-payout">$1.250</span></td>
        <td class="col-approval"><span class="task-approval">91%</span></td>
        <td class="col-remaining"><span class="task-remaining">38 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90433">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90441">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90441">
            Google Search Keyword &amp; Stay 90 Seconds on Article
          </a>
        </td>
        <td class="col-category"><span class="task-category">SEO &amp; Search</span></td>
        <td class="col-payout"><span class="task-payout">$0.060</span></td>
        <td class="col-approval"><span class="task-approval">99%</span></td>
        <td class="col-remaining"><span class="task-remaining">520 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90441">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90455">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90455">
            Watch YouTube Product Review (3 min) &amp; Leave Comment
          </a>
        </td>
        <td class="col-category"><span class="task-category">Video Engagement</span></td>
        <td class="col-payout"><span class="task-payout">$0.120</span></td>
        <td class="col-approval"><span class="task-approval">96%</span></td>
        <td class="col-remaining"><span class="task-remaining">87 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90455">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90462">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90462">
            Complete 5-Minute SaaS Onboarding Usability Feedback
          </a>
        </td>
        <td class="col-category"><span class="task-category">Testing &amp; Feedback</span></td>
        <td class="col-payout"><span class="task-payout">$0.800</span></td>
        <td class="col-approval"><span class="task-approval">93%</span></td>
        <td class="col-remaining"><span class="task-remaining">24 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90462">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90478">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90478">
            Subscribe Telegram News Channel &amp; React to Pinned Post
          </a>
        </td>
        <td class="col-category"><span class="task-category">Social Media</span></td>
        <td class="col-payout"><span class="task-payout">$0.040</span></td>
        <td class="col-approval"><span class="task-approval">97%</span></td>
        <td class="col-remaining"><span class="task-remaining">415 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90478">View</a></td>
      </tr>
      <tr class="task-row" data-task-id="tb-90489">
        <td class="col-title">
          <a class="task-title" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90489">
            Create Free Account &amp; Upload Sample Portfolio PDF
          </a>
        </td>
        <td class="col-category"><span class="task-category">Sign Up</span></td>
        <td class="col-payout"><span class="task-payout">$0.620</span></td>
        <td class="col-approval"><span class="task-approval">89%</span></td>
        <td class="col-remaining"><span class="task-remaining">64 left</span></td>
        <td><a class="task-view-btn" href="/publishers/index.php?pg=earn&tab=tasks_view&id=90489">View</a></td>
      </tr>
    </tbody>
  </table>
</div>`;
