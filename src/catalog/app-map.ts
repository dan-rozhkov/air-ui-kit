// Two apps as a test agent's runs saw them: every screen the runs reached, grouped by the
// app's areas, the taps between screens with how often the runs took them, and the tests and
// bugs on each screen. Buddy is a phone budgeting app, Origin a desktop finance web app; the
// screenshots are theirs, from their public screen recordings. Positions are not stored:
// the map lays the screens out itself.

const shots = import.meta.glob<string>("./app-map/*.webp", { eager: true, import: "default" });
function shot(id: string) {
  const url = shots[`./app-map/${id}.webp`];
  if (!url) throw new Error(`No screenshot ${id}`);
  return url;
}
const pad = (index: number) => String(index).padStart(2, "0");

/** The colour an area gets on the map: a chart series colour, or grey for a minor area. */
export type AppMapTone = "blue" | "orange" | "teal" | "grey";

export type AppMapArea = {
  id: string;
  name: string;
  tone: AppMapTone;
};

export type AppMapBug = {
  id: string;
  title: string;
  severity: "critical" | "major" | "minor";
  /** The test whose run found it. */
  testKey: string;
};

export type AppMapTest = {
  key: string;
  title: string;
  status: "passed" | "failed";
};

export type AppMapScreen = {
  id: string;
  name: string;
  area: string;
  description: string;
  /** How many times the runs saw this screen. */
  observations: number;
  /** Screenshot URLs, the first is the screen's thumbnail. */
  captures: string[];
  tests: AppMapTest[];
  bugs: AppMapBug[];
};

export type AppMapTransition = {
  from: string;
  to: string;
  /** How many times the runs took this tap. */
  count: number;
};

export type AppMap = {
  app: string;
  /** Phone screenshots (portrait) or desktop browser screenshots (landscape). */
  platform: "ios" | "web";
  /** Where the runs start: the screen the start marker points at. */
  entry: string;
  runs: number;
  areas: AppMapArea[];
  screens: AppMapScreen[];
  transitions: AppMapTransition[];
};

const capture = (flow: string, index: number) => shot(`buddy-${flow}-${pad(index)}`);

// The phone suite: ten tests, two of them failed.
const buddyTests: AppMapTest[] = [
  { key: "delete-expense-ios", title: "delete-expense-ios", status: "failed" },
  { key: "monthly-budget-ios", title: "monthly-budget-ios", status: "failed" },
  { key: "expense-detail-ios", title: "expense-detail-ios", status: "passed" },
  { key: "date-filter-month-ios", title: "date-filter-month-ios", status: "passed" },
  { key: "edit-expense-ios", title: "edit-expense-ios", status: "passed" },
  { key: "spending-overview-ios", title: "spending-overview-ios", status: "passed" },
  { key: "receipt-scan-ios", title: "receipt-scan-ios", status: "passed" },
  { key: "category-filter-ios", title: "category-filter-ios", status: "passed" },
  { key: "add-expense-flow-ios", title: "add-expense-flow-ios", status: "passed" },
  { key: "core-flow-ios", title: "core-flow-ios", status: "passed" },
];
const testByKey = new Map(buddyTests.map((test) => [test.key, test]));
const tests = (...keys: string[]): AppMapTest[] =>
  keys.map((key) => {
    const test = testByKey.get(key);
    if (!test) throw new Error(`No suite test ${key}`);
    return test;
  });

const areas: AppMapArea[] = [
  { id: "overview", name: "Overview", tone: "blue" },
  { id: "transactions", name: "Transactions", tone: "orange" },
  { id: "budget", name: "Budget", tone: "teal" },
  { id: "filters", name: "Filters", tone: "grey" },
];

const screens: AppMapScreen[] = [
  {
    id: "overview",
    name: "Overview",
    area: "overview",
    description:
      "The household’s spending for the month: income, expenses and what is left, with the lifestyle ring and the add button.",
    observations: 268,
    captures: [
      capture("overview", 3),
      capture("add", 1),
      capture("add", 13),
      capture("filter", 1),
      capture("period", 4),
      capture("overview", 1),
    ],
    tests: tests(
      "expense-detail-ios",
      "date-filter-month-ios",
      "receipt-scan-ios",
      "category-filter-ios",
      "add-expense-flow-ios",
      "core-flow-ios",
    ),
    bugs: [],
  },
  {
    id: "spending-breakdown",
    name: "Spending breakdown",
    area: "overview",
    description: "Spending by head category and category, with the share of each.",
    observations: 74,
    captures: [capture("overview", 4), capture("overview", 5)],
    tests: tests("expense-detail-ios"),
    bugs: [],
  },
  {
    id: "household-members",
    name: "Household members",
    area: "overview",
    description: "Who shares the household budget and how much each member spent.",
    observations: 31,
    captures: [capture("overview", 6), capture("overview", 2)],
    tests: tests("expense-detail-ios"),
    bugs: [],
  },
  {
    id: "new-transaction",
    name: "New transaction",
    area: "transactions",
    description:
      "Enter an amount, then pick its type, category, wallet, date and repeat; Save adds it to the overview.",
    observations: 192,
    captures: [
      capture("add", 3),
      capture("add", 2),
      capture("add", 5),
      capture("add", 6),
      capture("add", 8),
      capture("add", 12),
    ],
    tests: tests("receipt-scan-ios", "add-expense-flow-ios"),
    bugs: [],
  },
  {
    id: "choose-category",
    name: "Choose category",
    area: "transactions",
    description: "Search or tap a category for the new transaction.",
    observations: 88,
    captures: [capture("add", 4)],
    tests: tests("receipt-scan-ios", "add-expense-flow-ios"),
    bugs: [],
  },
  {
    id: "choose-wallet",
    name: "Choose wallet",
    area: "transactions",
    description: "The wallet the money leaves: spending, savings, cash or credit.",
    observations: 40,
    captures: [capture("add", 7)],
    tests: tests("add-expense-flow-ios"),
    bugs: [],
  },
  {
    id: "repeat",
    name: "Repeat",
    area: "transactions",
    description: "How often a transaction repeats, from never to every month.",
    observations: 22,
    captures: [capture("add", 10), capture("add", 9)],
    tests: tests("add-expense-flow-ios"),
    bugs: [],
  },
  {
    id: "budget-plan",
    name: "Budget plan",
    area: "budget",
    description: "Planned income and expenses per category for the budget period.",
    observations: 126,
    captures: [capture("budget", 5), capture("budget", 4), capture("budget", 6)],
    tests: tests("monthly-budget-ios", "spending-overview-ios", "core-flow-ios"),
    bugs: [],
  },
  {
    id: "budget-remaining",
    name: "Remaining budget",
    area: "budget",
    description: "What is left of each category this period, and how much is over.",
    observations: 97,
    captures: [capture("budget", 9), capture("budget", 8), capture("budget", 10)],
    tests: tests("monthly-budget-ios", "spending-overview-ios"),
    bugs: [
      {
        id: "B7",
        title: "Remaining budget still shows last month’s total after the period changes",
        severity: "major",
        testKey: "monthly-budget-ios",
      },
    ],
  },
  {
    id: "budget-insights",
    name: "Budget insights",
    area: "budget",
    description: "Daily budget, breakdown by kind and the projected result for the period.",
    observations: 58,
    captures: [capture("budget", 11), capture("budget", 12)],
    tests: tests("spending-overview-ios"),
    bugs: [],
  },
  {
    id: "edit-budget",
    name: "Editing budget",
    area: "budget",
    description: "Name, period and what the budget counts: savings and debt transfers.",
    observations: 36,
    captures: [
      capture("editbudget", 1),
      capture("editbudget", 2),
      capture("editbudget", 3),
      capture("editbudget", 4),
    ],
    tests: tests("edit-expense-ios"),
    bugs: [],
  },
  {
    id: "edit-categories",
    name: "Edit categories",
    area: "budget",
    description: "Add, remove and hide the categories of the household.",
    observations: 24,
    captures: [capture("editcat", 2), capture("editcat", 1), capture("editcat", 3)],
    tests: tests("delete-expense-ios"),
    bugs: [
      {
        id: "B8",
        title: "A removed category comes back after the app restarts",
        severity: "critical",
        testKey: "delete-expense-ios",
      },
    ],
  },
  {
    id: "period",
    name: "Period",
    area: "filters",
    description: "The period the overview covers: the budget’s, a fixed length or custom.",
    observations: 64,
    captures: [capture("period", 1), capture("filter", 2)],
    tests: tests("date-filter-month-ios"),
    bugs: [],
  },
  {
    id: "custom-period",
    name: "Custom period dates",
    area: "filters",
    description: "Pick the first and the last day of a custom period on a calendar.",
    observations: 29,
    captures: [capture("period", 3), capture("period", 2)],
    tests: tests("date-filter-month-ios"),
    bugs: [],
  },
  {
    id: "wallets-categories",
    name: "Wallets and categories",
    area: "filters",
    description: "Show only the transactions of some wallets and categories.",
    observations: 47,
    captures: [capture("filter", 4), capture("filter", 3)],
    tests: tests("category-filter-ios"),
    bugs: [],
  },
];

const transitions: AppMapTransition[] = [
  { from: "overview", to: "spending-breakdown", count: 21 },
  { from: "spending-breakdown", to: "overview", count: 19 },
  { from: "overview", to: "household-members", count: 6 },
  { from: "overview", to: "new-transaction", count: 42 },
  { from: "new-transaction", to: "overview", count: 31 },
  { from: "new-transaction", to: "choose-category", count: 38 },
  { from: "choose-category", to: "new-transaction", count: 36 },
  { from: "new-transaction", to: "choose-wallet", count: 12 },
  { from: "choose-wallet", to: "new-transaction", count: 11 },
  { from: "new-transaction", to: "repeat", count: 6 },
  { from: "overview", to: "budget-plan", count: 17 },
  { from: "budget-plan", to: "budget-remaining", count: 15 },
  { from: "budget-remaining", to: "budget-insights", count: 11 },
  { from: "budget-remaining", to: "budget-plan", count: 4 },
  { from: "budget-insights", to: "edit-budget", count: 8 },
  { from: "edit-budget", to: "budget-plan", count: 7 },
  { from: "edit-budget", to: "edit-categories", count: 4 },
  { from: "overview", to: "period", count: 14 },
  { from: "period", to: "custom-period", count: 7 },
  { from: "custom-period", to: "overview", count: 6 },
  { from: "period", to: "wallets-categories", count: 3 },
  { from: "overview", to: "wallets-categories", count: 9 },
  { from: "wallets-categories", to: "overview", count: 8 },
];

/** Fifteen screens in four areas; two of them have bugs from the failed tests. */
export const buddyMap: AppMap = {
  app: "Buddy",
  platform: "ios",
  entry: "overview",
  runs: buddyTests.length,
  areas,
  screens,
  transitions,
};

// The same map for a desktop web app: Origin, a personal finance app, from its Mobbin flows
// Spending, Breakdown and budget, Transactions, Forecast and Creating a forecast
// (mobbin.com/flows/eb1ed0e4-4733-4d67-b07c-c849cfdd22e8, 11843e2a-72d5-4ac6-a824-d419d92f935b,
// 8d68d57f-2637-4eee-a7be-c788bc904610, d3023e81-39b1-42f5-938c-3369d884c70d,
// 79ca4173-bc72-431c-b8e8-c966d0dee0b4). Its tests are a web suite of the same shape as the
// iOS one, with statuses from the fixture attempts' verdicts.
const originCapture = (flow: string, index: number) => shot(`origin-${flow}-${pad(index)}`);

const PASSED = "passed";
const FAILED = "failed";
const originTests = {
  home: { key: "home-net-worth-web", title: "home-net-worth-web", status: PASSED },
  spending: { key: "spending-overview-web", title: "spending-overview-web", status: PASSED },
  transactions: {
    key: "transactions-recategorize-web",
    title: "transactions-recategorize-web",
    status: FAILED,
  },
  budget: { key: "edit-budget-web", title: "edit-budget-web", status: PASSED },
  reports: { key: "cash-flow-report-web", title: "cash-flow-report-web", status: PASSED },
  setup: { key: "create-forecast-web", title: "create-forecast-web", status: FAILED },
  scenarios: { key: "forecast-scenarios-web", title: "forecast-scenarios-web", status: PASSED },
} satisfies Record<string, AppMapTest>;
const t = originTests;

const originScreens: AppMapScreen[] = [
  {
    id: "home",
    name: "Home",
    area: "home",
    description:
      "Net worth over time, this month’s spending by day, recent transactions and the budget left.",
    observations: 214,
    captures: [originCapture("spending", 1)],
    tests: [t.home, t.spending, t.transactions, t.setup, t.scenarios],
    bugs: [],
  },
  {
    id: "spending",
    name: "Spending",
    area: "spending",
    description:
      "Spend this month against last month, latest and upcoming transactions, and the category breakdown.",
    observations: 163,
    captures: [
      originCapture("spending", 2),
      originCapture("spending", 3),
      originCapture("spending", 4),
      originCapture("spending", 5),
    ],
    tests: [t.spending, t.transactions, t.budget, t.reports],
    bugs: [],
  },
  {
    id: "transactions",
    name: "Transactions",
    area: "spending",
    description:
      "Every transaction with its category, account, date and amount; search, filter and change a category inline.",
    observations: 97,
    captures: [originCapture("transactions", 2)],
    tests: [t.transactions],
    bugs: [
      {
        id: "B10",
        title: "A changed category reverts after the table re-sorts by date",
        severity: "critical",
        testKey: t.transactions.key,
      },
    ],
  },
  {
    id: "breakdown",
    name: "Breakdown",
    area: "spending",
    description: "Spending per month over a year and by category for the chosen month.",
    observations: 72,
    captures: [
      originCapture("breakdown", 2),
      originCapture("breakdown", 3),
      originCapture("breakdown", 4),
    ],
    tests: [t.budget],
    bugs: [],
  },
  {
    id: "budget",
    name: "Budget",
    area: "spending",
    description: "Spent and available per budget category, with Edit budget.",
    observations: 48,
    captures: [originCapture("breakdown", 5)],
    tests: [t.budget],
    bugs: [],
  },
  {
    id: "reports",
    name: "Reports",
    area: "spending",
    description: "Income, expenses and net cash flow per month for a custom range.",
    observations: 39,
    captures: [originCapture("spending", 6), originCapture("spending", 7)],
    tests: [t.reports],
    bugs: [],
  },
  {
    id: "cash-flow",
    name: "Cash flow",
    area: "spending",
    description: "Where income goes, as a flow from income sources into spending categories.",
    observations: 31,
    captures: [originCapture("spending", 8), originCapture("spending", 9)],
    tests: [t.reports],
    bugs: [],
  },
  {
    id: "forecast-intro",
    name: "Forecast intro",
    area: "forecast",
    description: "What the forecast shows before there is one, with Start forecasting.",
    observations: 44,
    captures: [originCapture("forecast", 2)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "forecast",
    name: "Forecast",
    area: "forecast",
    description:
      "Net worth projected to the end of life, with life events on the line and a summary of what drives it.",
    observations: 66,
    captures: [
      originCapture("forecast", 3),
      originCapture("forecast", 4),
      originCapture("forecast", 5),
    ],
    tests: [t.setup, t.scenarios],
    bugs: [],
  },
  {
    id: "exploration",
    name: "Exploration",
    area: "forecast",
    description: "Changes that would improve the forecast, and new scenarios to compare.",
    observations: 23,
    captures: [originCapture("forecast", 6)],
    tests: [t.scenarios],
    bugs: [],
  },
  {
    id: "projection",
    name: "Assets and liabilities",
    area: "forecast",
    description: "The forecast as a table of assets and liabilities per year of age.",
    observations: 19,
    captures: [originCapture("forecast", 7), originCapture("forecast", 8)],
    tests: [t.scenarios],
    bugs: [],
  },
  {
    id: "setup-start",
    name: "Forecast your future",
    area: "setup",
    description: "What the forecast does and how it is built, with Get started.",
    observations: 41,
    captures: [originCapture("setup", 2)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "about-you",
    name: "About you",
    area: "setup",
    description: "Date of birth, address, tax filing status, dependents and a partner.",
    observations: 40,
    captures: [originCapture("setup", 3), originCapture("setup", 4)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "accounts",
    name: "Review accounts",
    area: "setup",
    description: "The linked accounts the forecast starts from, with Add account.",
    observations: 38,
    captures: [originCapture("setup", 5)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "expenses",
    name: "Review expenses",
    area: "setup",
    description: "Expenses of the last twelve months and the monthly amount the forecast assumes.",
    observations: 37,
    captures: [originCapture("setup", 7), originCapture("setup", 8)],
    tests: [t.setup],
    bugs: [
      {
        id: "B11",
        title:
          "Expenses per month keeps the edited amount after Back, but the forecast uses the old one",
        severity: "major",
        testKey: t.setup.key,
      },
    ],
  },
  {
    id: "retirement",
    name: "Retirement goals",
    area: "setup",
    description: "Retirement lifestyle, target age and contributions.",
    observations: 30,
    captures: [originCapture("setup", 10), originCapture("setup", 11)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "end-of-life",
    name: "Planning through end of life",
    area: "setup",
    description: "Life expectancy and whether to leave a legacy.",
    observations: 28,
    captures: [originCapture("setup", 12)],
    tests: [t.setup],
    bugs: [],
  },
  {
    id: "forecast-ready",
    name: "Forecast ready",
    area: "setup",
    description: "Creating the forecast, then View your forecast or Add life events.",
    observations: 27,
    captures: [originCapture("setup", 13), originCapture("setup", 14)],
    tests: [t.setup],
    bugs: [],
  },
];

/** Eighteen desktop screens in four areas; two of them have bugs from the failed tests. */
export const originMap: AppMap = {
  app: "Origin",
  platform: "web",
  entry: "home",
  runs: Object.keys(originTests).length,
  areas: [
    { id: "home", name: "Home", tone: "blue" },
    { id: "spending", name: "Spending", tone: "orange" },
    { id: "forecast", name: "Forecast", tone: "teal" },
    { id: "setup", name: "Forecast setup", tone: "grey" },
  ],
  screens: originScreens,
  transitions: [
    { from: "home", to: "spending", count: 24 },
    { from: "spending", to: "home", count: 9 },
    { from: "home", to: "forecast-intro", count: 11 },
    { from: "spending", to: "transactions", count: 18 },
    { from: "transactions", to: "spending", count: 10 },
    { from: "transactions", to: "breakdown", count: 6 },
    { from: "breakdown", to: "budget", count: 12 },
    { from: "budget", to: "breakdown", count: 5 },
    { from: "transactions", to: "reports", count: 8 },
    { from: "reports", to: "cash-flow", count: 7 },
    { from: "breakdown", to: "cash-flow", count: 3 },
    { from: "forecast-intro", to: "setup-start", count: 11 },
    { from: "setup-start", to: "about-you", count: 11 },
    { from: "about-you", to: "accounts", count: 10 },
    { from: "accounts", to: "expenses", count: 10 },
    { from: "expenses", to: "retirement", count: 8 },
    { from: "retirement", to: "expenses", count: 2 },
    { from: "retirement", to: "end-of-life", count: 8 },
    { from: "end-of-life", to: "forecast-ready", count: 8 },
    { from: "forecast-ready", to: "forecast", count: 8 },
    { from: "forecast", to: "exploration", count: 6 },
    { from: "forecast", to: "projection", count: 5 },
    { from: "projection", to: "forecast", count: 3 },
  ],
};

export const appMaps = [buddyMap, originMap];
