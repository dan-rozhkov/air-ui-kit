import {
  type ComponentProps,
  type CSSProperties,
  createContext,
  type ReactElement,
  type ReactNode,
  use,
  useSyncExternalStore,
} from "react";
import {
  Legend,
  type LegendPayload,
  ResponsiveContainer,
  Tooltip,
  type TooltipPayloadEntry,
} from "recharts";
import { cn } from "./cn";
import { Tooltip as HoverTooltip } from "./tooltip";

/**
 * Series of a chart by data key: the name people read and the colour it draws in.
 * Colours are the series tokens in fixed order, `var(--color-chart-1)` to
 * `var(--color-chart-5)`. A series keeps its colour when a filter hides others.
 */
export type ChartConfig = Record<string, { label: ReactNode; color?: string }>;

const ChartContext = createContext<{ config: ChartConfig } | null>(null);

function useChart() {
  const context = use(ChartContext);
  if (!context) throw new Error("Chart parts must sit inside <ChartContainer>");
  return context;
}

const reducedMotion = "(prefers-reduced-motion: reduce)";

/** False when the reader asked for less motion. Pass it to `isAnimationActive`. */
export function useChartAnimation() {
  return !useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(reducedMotion);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => matchMedia(reducedMotion).matches,
    () => true,
  );
}

/** Axis props for the Int UI look: no tick marks, no axis rule, muted 12px labels. */
export const chartAxis = { tickLine: false, axisLine: false, tickMargin: 8 } as const;

/**
 * Stroke for touching marks (stacked segments, pie sectors): a 1px edge in the
 * surface colour on each side makes a 2px gap between neighbours.
 */
export const chartGap = { stroke: "var(--chart-surface)", strokeWidth: 1 } as const;

/** The 4px rounded data end of a column, square at the baseline. */
export const chartBarRadius = 4;

type ChartContainerProps = {
  config: ChartConfig;
  /** What the chart shows, read out as the figure's name. */
  "aria-label": string;
  /** A Recharts chart: BarChart, AreaChart, LineChart, PieChart… */
  children: ReactElement;
  className?: string;
};

/**
 * Wraps a Recharts chart, shadcn/ui style. Each config key becomes a
 * `--color-<key>` variable, so marks use `fill="var(--color-junie)"`. Grid, axes
 * and the hover cursor take Int UI tokens and follow the theme.
 */
export function ChartContainer({
  config,
  "aria-label": label,
  children,
  className,
}: ChartContainerProps) {
  const vars: Record<string, string> = {};
  for (const [key, series] of Object.entries(config)) {
    if (series.color) vars[`--color-${key}`] = series.color;
  }
  return (
    <ChartContext value={{ config }}>
      <figure
        data-slot="chart"
        aria-label={label}
        style={vars as CSSProperties}
        className={cn(
          "relative aspect-video w-full min-w-0 text-xs [--chart-surface:var(--color-panel)]",
          "[&_.recharts-cartesian-axis-tick_text]:fill-muted [&_.recharts-polar-angle-axis-tick_text]:fill-muted",
          "[&_.recharts-cartesian-grid_line]:stroke-chart-grid [&_.recharts-polar-grid_*]:stroke-chart-grid",
          "[&_.recharts-reference-line_line]:stroke-border [&_.recharts-label]:fill-muted",
          "[&_.recharts-rectangle.recharts-tooltip-cursor]:fill-hover [&_.recharts-rectangle.recharts-tooltip-cursor]:stroke-none [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border",
          "[&_.recharts-radial-bar-background-sector]:fill-hover",
          "[&_.recharts-layer]:outline-none [&_.recharts-sector]:outline-none [&_.recharts-surface]:rounded-sm",
          "[&_.recharts-surface]:outline-none [&_.recharts-surface:focus-visible]:outline-solid [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-focus",
          "[&_.recharts-wrapper]:mx-auto",
          className,
        )}
      >
        <ResponsiveContainer initialDimension={{ width: 640, height: 360 }}>
          {children}
        </ResponsiveContainer>
      </figure>
    </ChartContext>
  );
}

type SeriesItem = { dataKey?: unknown; name?: unknown; payload?: unknown };

/** The config key of a tooltip row or legend item: the slice's name for pies, else the data key. */
function seriesKey(item: SeriesItem, nameKey?: string) {
  const datum = item.payload as Record<string, unknown> | undefined;
  const key = (nameKey ? datum?.[nameKey] : undefined) ?? item.dataKey ?? item.name;
  return typeof key === "string" || typeof key === "number" ? String(key) : undefined;
}

/** Recharts sorts by name; keep the config's order, which is the colour order. */
function byConfig<T>(
  items: readonly T[],
  config: ChartConfig,
  key: (item: T) => string | undefined,
) {
  const order = Object.keys(config);
  const rank = (item: T) => {
    const index = order.indexOf(key(item) ?? "");
    return index === -1 ? order.length : index;
  };
  return items.toSorted((a, b) => rank(a) - rank(b));
}

/**
 * Recharts' Tooltip. Give it `content={<ChartTooltipContent />}`. On bars the
 * hovered band gets a quiet Hover wash with 4px corners and no outline.
 */
export function ChartTooltip(props: ComponentProps<typeof Tooltip>) {
  return <Tooltip cursor={{ radius: 4, stroke: "none" }} {...props} />;
}

type Indicator = "line" | "square";

function Key({ color, indicator }: { color?: string; indicator: Indicator }) {
  return (
    <span
      aria-hidden
      data-slot="chart-key"
      className={cn(
        "shrink-0",
        indicator === "line" ? "h-0.5 w-3 rounded-full" : "size-2.5 rounded-[2px]",
      )}
      style={{ background: color }}
    />
  );
}

type ChartTooltipContentProps = {
  // Recharts fills these in when it clones the element.
  active?: boolean;
  payload?: ReadonlyArray<TooltipPayloadEntry>;
  label?: ReactNode;
  /** Line keys suit lines and areas, squares suit bars and sectors. */
  indicator?: Indicator;
  hideLabel?: boolean;
  /** For pies: the field of a datum that names its slice, like "model". */
  nameKey?: string;
  /** Adds a total row, for stacked charts. */
  total?: boolean;
  labelFormatter?: (label: ReactNode) => ReactNode;
  valueFormatter?: (value: number) => ReactNode;
};

const defaultFormat = (value: number) => value.toLocaleString("en-US");

/**
 * The hover readout: the period on top, then every series at that point with
 * its key, name and value. Same Gray card as the Tooltip component.
 */
export function ChartTooltipContent({
  active,
  payload,
  label,
  indicator = "square",
  hideLabel,
  nameKey,
  total,
  labelFormatter,
  valueFormatter = defaultFormat,
}: ChartTooltipContentProps) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;
  const rows = byConfig(
    payload.filter((item) => item.type !== "none"),
    config,
    (item) => seriesKey(item, nameKey),
  );
  const sum = rows.reduce((acc, item) => acc + Number(item.value ?? 0), 0);
  return (
    <div
      data-slot="chart-tooltip"
      className="grid min-w-36 gap-1.5 rounded-md border border-tooltip-border bg-tooltip px-2.5 py-1.5 text-xs text-tooltip-fg shadow-md"
    >
      {hideLabel ? null : (
        <div className="font-medium">{labelFormatter ? labelFormatter(label) : label}</div>
      )}
      <ul className="grid gap-1">
        {rows.map((item, index) => {
          const datum = item.payload as Record<string, unknown> | undefined;
          const key = seriesKey(item, nameKey) ?? String(index);
          const color = (datum?.fill as string | undefined) ?? item.color ?? `var(--color-${key})`;
          return (
            <li key={key} className="flex items-center gap-2">
              <Key color={color} indicator={indicator} />
              <span className="text-tooltip-muted">{config[key]?.label ?? item.name}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">
                {valueFormatter(Number(item.value ?? 0))}
              </span>
            </li>
          );
        })}
      </ul>
      {total && rows.length > 1 ? (
        <div className="flex items-center gap-2 border-t border-tooltip-border pt-1.5">
          <span className="text-tooltip-muted">Total</span>
          <span className="ml-auto font-medium tabular-nums">{valueFormatter(sum)}</span>
        </div>
      ) : null}
    </div>
  );
}

/** Recharts' Legend. Give it `content={<ChartLegendContent />}`. */
export const ChartLegend = Legend;

type ChartLegendContentProps = {
  payload?: ReadonlyArray<LegendPayload>;
  verticalAlign?: "top" | "middle" | "bottom";
  indicator?: Indicator;
  nameKey?: string;
  className?: string;
};

/** The legend: a key mark and the series name in muted text, never in the series colour. */
export function ChartLegendContent({
  payload,
  verticalAlign = "bottom",
  indicator = "square",
  nameKey,
  className,
}: ChartLegendContentProps) {
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <ul
      data-slot="chart-legend"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className,
      )}
    >
      {byConfig(
        payload.filter((item) => item.type !== "none"),
        config,
        (item) => seriesKey(item, nameKey) ?? String(item.value),
      ).map((item) => {
        const key = seriesKey(item, nameKey) ?? String(item.value);
        return (
          <li key={key} className="flex items-center gap-1.5">
            <Key color={item.color} indicator={indicator} />
            {config[key]?.label ?? item.value}
          </li>
        );
      })}
    </ul>
  );
}

type Delta = {
  /** Signed text, like "+4.2%". */
  value: string;
  direction: "up" | "down";
  /** Whether this direction is good news: credits up is not, acceptance up is. */
  good: boolean;
  /** The period it compares to, like "vs last week". */
  period: string;
};

type StatTileProps = {
  label: string;
  value: ReactNode;
  delta?: Delta;
  /** A dozen points or so; the last one is the current period. */
  trend?: number[];
  className?: string;
};

/** A KPI: label, the number, change against a named period and a sparkline. */
export function StatTile({ label, value, delta, trend, className }: StatTileProps) {
  return (
    <section
      aria-label={label}
      data-slot="stat-tile"
      className={cn(
        "grid min-w-0 content-start gap-1 rounded-lg border border-separator bg-panel p-pad",
        className,
      )}
    >
      <span className="text-xs text-muted">{label}</span>
      <div className="flex items-end justify-between gap-3">
        <span className="text-xl font-semibold">{value}</span>
        {trend ? <Sparkline values={trend} /> : null}
      </div>
      {delta ? (
        <span className="flex items-baseline gap-1 text-xs">
          <span
            className={cn("font-medium tabular-nums", delta.good ? "text-success" : "text-error")}
          >
            <span aria-hidden>{delta.direction === "up" ? "↑ " : "↓ "}</span>
            {delta.value}
          </span>
          <span className="text-muted">{delta.period}</span>
        </span>
      ) : null}
    </section>
  );
}

type SparklineProps = { values: number[]; className?: string };

/** A 2px line in a quiet tone with the current point in the accent. Decorative. */
export function Sparkline({ values, className }: SparklineProps) {
  const width = 72;
  const height = 24;
  const pad = 3;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const points = values.map((v, i) => [
    pad + (i / Math.max(values.length - 1, 1)) * (width - pad * 2),
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ]);
  const last = points.at(-1) ?? [0, 0];
  return (
    <svg
      aria-hidden
      data-slot="sparkline"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0 overflow-visible", className)}
    >
      <polyline
        points={points.map((p) => p.join(",")).join(" ")}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-muted opacity-60"
      />
      <circle cx={last[0]} cy={last[1]} r={3} className="fill-chart-1" />
    </svg>
  );
}

export type BreakdownPart = { key: string; label: string; value: number; color: string };

type BreakdownBarProps = {
  /** Names the whole, like "Mira Holm's AI credits". */
  label: string;
  parts: BreakdownPart[];
  /** The longest bar's total, so rows compare by length. Defaults to this bar's own total. */
  max?: number;
  valueFormatter?: (value: number) => string;
  className?: string;
} & Omit<ComponentProps<"div">, "children">;

/**
 * Air's "Consumption breakdown": a thin bar split by agent, its length relative
 * to the largest row. Each part names itself on hover; the bar's accessible name
 * reads every part with its share.
 */
export function BreakdownBar({
  label,
  parts,
  max,
  valueFormatter = defaultFormat,
  className,
  ...props
}: BreakdownBarProps) {
  const sum = parts.reduce((acc, p) => acc + p.value, 0);
  const shown = parts.filter((p) => p.value > 0);
  const summary = shown
    .map((p) => `${p.label} ${valueFormatter(p.value)} (${Math.round((p.value / sum) * 100)}%)`)
    .join(", ");
  return (
    // An <img> can't hold the parts that show their own tooltips.
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="img"
      aria-label={`${label}: ${summary}`}
      data-slot="breakdown-bar"
      className={cn("flex h-2 w-full items-stretch", className)}
      {...props}
    >
      <div className="flex gap-0.5" style={{ width: `${(sum / ((max ?? sum) || 1)) * 100}%` }}>
        {shown.map((part) => (
          <HoverTooltip
            key={part.key}
            side="top"
            content={
              <span className="flex items-center gap-2 text-xs">
                <Key color={part.color} indicator="square" />
                <span className="text-tooltip-muted">{part.label}</span>
                <span className="font-medium tabular-nums">{valueFormatter(part.value)}</span>
              </span>
            }
          >
            <span
              className="min-w-0.5 rounded-full transition-[filter] hover:brightness-125 motion-reduce:transition-none"
              style={{ flexGrow: part.value, flexBasis: 0, background: part.color }}
            />
          </HoverTooltip>
        ))}
      </div>
    </div>
  );
}

type SeriesLegendProps = { config: ChartConfig; indicator?: Indicator; className?: string };

/** A legend outside a chart, for a table of breakdown bars or several small charts. */
export function SeriesLegend({ config, indicator = "square", className }: SeriesLegendProps) {
  return (
    <ul
      data-slot="chart-legend"
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted", className)}
    >
      {Object.entries(config).map(([key, series]) => (
        <li key={key} className="flex items-center gap-1.5">
          <Key color={series.color} indicator={indicator} />
          {series.label}
        </li>
      ))}
    </ul>
  );
}
