import type { ChartConfig } from "@/ui/chart";

// Sample Air Teams analytics for the shop-api organisation. Made-up numbers,
// shaped like the Air "AI credit consumption" and "AI activity and impact" pages.

export const agents = {
  junie: { label: "Junie", color: "var(--color-chart-1)" },
  claude: { label: "Claude Agent", color: "var(--color-chart-2)" },
  codex: { label: "Codex", color: "var(--color-chart-3)" },
  gemini: { label: "Gemini CLI", color: "var(--color-chart-4)" },
  other: { label: "Other", color: "var(--color-chart-5)" },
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
  human: { label: "Human", color: "var(--color-chart-3)" },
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
