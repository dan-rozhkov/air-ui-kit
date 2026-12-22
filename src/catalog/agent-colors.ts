import type { ChartConfig } from "@/ui/chart";

/**
 * The colour each agent takes in every chart: the series tokens in fixed order, so an
 * agent looks the same on the overview, the usage reports and the chart page.
 */
export const agentColors = {
  Claude: "var(--color-chart-1)",
  Codex: "var(--color-chart-2)",
  Junie: "var(--color-chart-3)",
  Gemini: "var(--color-chart-4)",
  Other: "var(--color-chart-5)",
} as const;

type AgentSeries = keyof typeof agentColors;

/** One agent as a chart series: its name and its colour. */
export const agentSeries = (name: AgentSeries) =>
  ({ label: name, color: agentColors[name] }) satisfies ChartConfig[string];
