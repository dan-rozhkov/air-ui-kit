import { agentSeries } from "@/catalog/agent-colors";
import type { ChartConfig } from "@/ui/chart";

// Sample Air Teams analytics for the shop-api organisation. Made-up numbers,
// shaped like the Air "AI credit consumption" and "AI activity and impact" pages.

export const agents = {
  claude: agentSeries("Claude"),
  codex: agentSeries("Codex"),
  junie: agentSeries("Junie"),
  gemini: agentSeries("Gemini"),
  other: agentSeries("Other"),
} satisfies ChartConfig;

export type AgentKey = keyof typeof agents;
export const agentKeys = Object.keys(agents) as AgentKey[];

const base: Record<AgentKey, number> = {
  junie: 420,
  claude: 310,
  codex: 190,
  gemini: 120,
  other: 40,
};

// 30 days up to 3 December 2026. Weekends drop, a release push lifts the last week.
export const dailyCredits = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 4 + i));
  const weekday = date.getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.25 : 1;
  const push = i >= 23 ? 1.35 : 1;
  const row: { date: string } & Record<AgentKey, number> = {
    date: date.toISOString().slice(0, 10),
    junie: 0,
    claude: 0,
    codex: 0,
    gemini: 0,
    other: 0,
  };
  agentKeys.forEach((key, k) => {
    const wave = 1 + 0.18 * Math.sin((i + k * 3) / 2.3);
    row[key] = Math.round(base[key] * weekend * push * wave);
  });
  return row;
});

/** Axis and total labels: 800, 4K, 12K, 25.4K. */
export const compact = (value: number) =>
  value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export const accessConfig = {
  access: { label: "Principals with AI access", color: "var(--color-chart-1)" },
  active: { label: "Active AI consumers", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

export const monthlyAccess = [
  { month: "Jul", access: 38, active: 21 },
  { month: "Aug", access: 41, active: 26 },
  { month: "Sep", access: 44, active: 31 },
  { month: "Oct", access: 52, active: 37 },
  { month: "Nov", access: 58, active: 46 },
  { month: "Dec", access: 61, active: 42 },
];

export const originConfig = {
  ai: { label: "AI", color: "var(--color-chart-1)" },
  human: { label: "Human", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

export const weeklyOrigin = [
  { week: "Sep 14", ai: 3120, human: 9840 },
  { week: "Sep 21", ai: 3560, human: 9420 },
  { week: "Sep 28", ai: 4010, human: 9710 },
  { week: "Oct 5", ai: 4480, human: 8930 },
  { week: "Oct 12", ai: 4920, human: 9150 },
  { week: "Oct 19", ai: 5340, human: 8620 },
  { week: "Oct 26", ai: 5110, human: 8040 },
  { week: "Nov 2", ai: 5890, human: 8310 },
  { week: "Nov 9", ai: 6420, human: 7980 },
  { week: "Nov 16", ai: 6870, human: 7720 },
  { week: "Nov 23", ai: 6150, human: 6410 },
  { week: "Nov 30", ai: 7380, human: 7560 },
];

export const acceptanceConfig = {
  chat: { label: "Chat-based agents", color: "var(--color-chart-1)" },
  editor: { label: "In-editor features", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

export const weeklyAcceptance = [
  { week: "Sep 14", chat: 58, editor: 31 },
  { week: "Sep 21", chat: 61, editor: 33 },
  { week: "Sep 28", chat: 60, editor: 34 },
  { week: "Oct 5", chat: 64, editor: 33 },
  { week: "Oct 12", chat: 66, editor: 35 },
  { week: "Oct 19", chat: 65, editor: 37 },
  { week: "Oct 26", chat: 69, editor: 36 },
  { week: "Nov 2", chat: 70, editor: 38 },
  { week: "Nov 9", chat: 68, editor: 39 },
  { week: "Nov 16", chat: 72, editor: 40 },
  { week: "Nov 23", chat: 74, editor: 41 },
  { week: "Nov 30", chat: 71, editor: 42 },
];

export const modelConfig = {
  sonnet: { label: "Claude Sonnet", color: "var(--color-chart-1)" },
  gpt: { label: "GPT-5", color: "var(--color-chart-2)" },
  gemini: { label: "Gemini Pro", color: "var(--color-chart-3)" },
  opus: { label: "Claude Opus", color: "var(--color-chart-4)" },
  other: { label: "Other", color: "var(--color-chart-5)" },
} satisfies ChartConfig;

export const creditsByModel = [
  { model: "sonnet", credits: 11840, fill: "var(--color-sonnet)" },
  { model: "gpt", credits: 6210, fill: "var(--color-gpt)" },
  { model: "gemini", credits: 3470, fill: "var(--color-gemini)" },
  { model: "opus", credits: 2890, fill: "var(--color-opus)" },
  { model: "other", credits: 980, fill: "var(--color-other)" },
];

export type Consumer = { id: string; name: string; email: string } & Record<AgentKey, number>;

export const consumers: Consumer[] = [
  {
    id: "mira",
    name: "Mira Holm",
    email: "mira@shop.dev",
    junie: 1840,
    claude: 1220,
    codex: 410,
    gemini: 0,
    other: 60,
  },
  {
    id: "tomas",
    name: "Tomás Rey",
    email: "tomas@shop.dev",
    junie: 620,
    claude: 1690,
    codex: 880,
    gemini: 240,
    other: 0,
  },
  {
    id: "aiko",
    name: "Aiko Sato",
    email: "aiko@shop.dev",
    junie: 1310,
    claude: 280,
    codex: 0,
    gemini: 910,
    other: 120,
  },
  {
    id: "ben",
    name: "Ben Okafor",
    email: "ben@shop.dev",
    junie: 940,
    claude: 760,
    codex: 520,
    gemini: 0,
    other: 30,
  },
  {
    id: "lena",
    name: "Lena Vogt",
    email: "lena@shop.dev",
    junie: 410,
    claude: 330,
    codex: 690,
    gemini: 180,
    other: 0,
  },
  {
    id: "ci",
    name: "ci-review-bot",
    email: "Service account",
    junie: 0,
    claude: 1180,
    codex: 0,
    gemini: 0,
    other: 0,
  },
];

export const consumerTotal = (c: Consumer) => agentKeys.reduce((sum, key) => sum + c[key], 0);

// The Usage screen: the Air Teams "AI adoption and usage" and "Credit consumption"
// reports for the same organisation.

/** A time range filter, and how the charts group it: per day or per month. */
export const usageRanges = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "180", label: "Last 6 months" },
];

export const usageTools = [
  { value: "all", label: "All tools" },
  { value: "ide", label: "JetBrains IDEs" },
  { value: "air", label: "JetBrains Air" },
  { value: "gateway", label: "Air Gateway" },
];

/** The share of credits each tool takes, for a tool filter that changes the numbers. */
export const toolShare: Record<string, number> = { all: 1, ide: 0.34, air: 0.57, gateway: 0.09 };

/** The period each range covers, as the details panel prints it. */
export const rangePeriod: Record<string, string> = {
  "7": "Nov 27 – Dec 3, 2026",
  "30": "Nov 4 – Dec 3, 2026",
  "180": "Jun 7 – Dec 3, 2026",
};

/** How a range scales a month of credits. */
export const rangeScale: Record<string, number> = { "7": 0.27, "30": 1, "180": 5.4 };

export const dailyAccess = dailyCredits.map((day, i) => {
  const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
  const weekend = weekday === 0 || weekday === 6;
  return {
    date: day.date,
    access: 58 + Math.floor(i / 10),
    active: weekend ? 7 + (i % 4) : 33 + Math.round(6 * Math.sin(i / 2.1)) + (i >= 23 ? 4 : 0),
  };
});

const monthGrowth = [0.62, 0.7, 0.78, 0.86, 0.95, 1];
export const monthlyCredits = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, m) => {
  const row: { month: string } & Record<AgentKey, number> = {
    month,
    junie: 0,
    claude: 0,
    codex: 0,
    gemini: 0,
    other: 0,
  };
  agentKeys.forEach((key, k) => {
    const wave = 1 + 0.08 * Math.sin(m + k);
    row[key] = Math.round(base[key] * 22 * (monthGrowth[m] as number) * wave);
  });
  return row;
});

export const limitConfig = {
  hits: {
    label: "Total number of AI consumers who hit their limit",
    color: "var(--color-chart-1)",
  },
} satisfies ChartConfig;

const hitPattern = [
  0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 2, 1, 3, 0, 0, 2, 1,
];
export const dailyLimitHits = dailyCredits.map((day, i) => ({
  date: day.date,
  hits: hitPattern[i] ?? 0,
}));
export const monthlyLimitHits = [
  { month: "Jul", hits: 2 },
  { month: "Aug", hits: 3 },
  { month: "Sep", hits: 5 },
  { month: "Oct", hits: 4 },
  { month: "Nov", hits: 9 },
  { month: "Dec", hits: 6 },
];

/** One row of "AI credit limit hits": a person, or a service account and who made it. */
export type LimitHit = {
  id: string;
  name: string;
  email?: string;
  createdBy?: string;
  date: string;
};

export const limitHits: LimitHit[] = [
  { id: "h1", name: "Mira Holm", email: "mira@shop.dev", date: "2026-12-02" },
  { id: "h2", name: "ci-review-bot", createdBy: "Ben Okafor", date: "2026-12-02" },
  { id: "h3", name: "Tomás Rey", email: "tomas@shop.dev", date: "2026-11-29" },
  { id: "h4", name: "Mira Holm", email: "mira@shop.dev", date: "2026-11-29" },
  { id: "h5", name: "Priya Nair", email: "priya@shop.dev", date: "2026-11-28" },
  { id: "h6", name: "ci-review-bot", createdBy: "Ben Okafor", date: "2026-11-28" },
  { id: "h7", name: "Aiko Sato", email: "aiko@shop.dev", date: "2026-11-27" },
  { id: "h8", name: "Tomás Rey", email: "tomas@shop.dev", date: "2026-11-21" },
];

/** Every AI consumer on the Usage screen: the people above, then more of the team. */
export type Principal = Consumer & {
  kind: "user" | "service";
  /** The group the principal sits in, by id. */
  group: string;
  /** The day they last ran out of credits this period, if they did. */
  limitHit?: string;
};

export const principals: Principal[] = [
  ...consumers.map((c): Principal => {
    const extra: Record<string, Pick<Principal, "group" | "limitHit">> = {
      mira: { group: "payments", limitHit: "Dec 2" },
      tomas: { group: "catalog", limitHit: "Nov 29" },
      aiko: { group: "web", limitHit: "Nov 27" },
      ben: { group: "platform" },
      lena: { group: "payments" },
      ci: { group: "platform", limitHit: "Dec 2" },
    };
    return {
      ...c,
      kind: c.id === "ci" ? "service" : "user",
      ...(extra[c.id] ?? { group: "platform" }),
    };
  }),
  {
    id: "priya",
    name: "Priya Nair",
    email: "priya@shop.dev",
    kind: "user",
    group: "catalog",
    limitHit: "Nov 28",
    junie: 1120,
    claude: 940,
    codex: 160,
    gemini: 0,
    other: 40,
  },
  {
    id: "jonas",
    name: "Jonas Berg",
    email: "jonas@shop.dev",
    kind: "user",
    group: "web",
    junie: 880,
    claude: 0,
    codex: 0,
    gemini: 520,
    other: 90,
  },
  {
    id: "sofia",
    name: "Sofia Marin",
    email: "sofia@shop.dev",
    kind: "user",
    group: "web",
    junie: 310,
    claude: 450,
    codex: 0,
    gemini: 0,
    other: 0,
  },
  {
    id: "deploy",
    name: "release-bot",
    email: "Service account",
    kind: "service",
    group: "platform",
    junie: 0,
    claude: 0,
    codex: 380,
    gemini: 0,
    other: 0,
  },
];

/** Groups and subgroups, as the "Groups" view nests them. */
export type UsageGroup = { id: string; name: string; parent?: string };

export const usageGroups: UsageGroup[] = [
  { id: "backend", name: "Backend" },
  { id: "payments", name: "Payments", parent: "backend" },
  { id: "catalog", name: "Catalog", parent: "backend" },
  { id: "web", name: "Web" },
  { id: "platform", name: "Platform" },
];

/** The principals in a group, its subgroups' included. */
export function groupMembers(id: string): Principal[] {
  const ids = new Set([id, ...usageGroups.filter((g) => g.parent === id).map((g) => g.id)]);
  return principals.filter((p) => ids.has(p.group));
}

/** A group's credits per agent: the sum over its members. */
export function groupCredits(id: string): Record<AgentKey, number> {
  const sum = { junie: 0, claude: 0, codex: 0, gemini: 0, other: 0 };
  for (const member of groupMembers(id)) for (const key of agentKeys) sum[key] += member[key];
  return sum;
}

/** A session in the details panel: when it started, what it worked on, what it took. */
export type UsageSession = { id: string; start: string; task: string; credits: number };

const sessionTasks = [
  "Fix discount rounding at checkout",
  "Paginate the orders endpoint",
  "Upgrade Ktor to 3.2",
  "Find the flaky OrderTest",
  "Draft the order delay emails",
  "Review PR #318, the rounding fix",
];
const sessionStarts = ["Dec 2, 10:14 AM", "Nov 29, 3:40 PM", "Nov 27, 9:05 AM", "Nov 24, 1:22 PM"];

/** The four sessions that took the most of a principal's credits. */
export function topSessions(principal: Principal): UsageSession[] {
  const total = consumerTotal(principal);
  const shares = [0.14, 0.09, 0.07, 0.05];
  const offset = principal.id.length % sessionTasks.length;
  return shares.map((share, i) => ({
    id: `${principal.id}-${i}`,
    start: sessionStarts[i] as string,
    task: sessionTasks[(offset + i) % sessionTasks.length] as string,
    credits: Math.round(total * share),
  }));
}
