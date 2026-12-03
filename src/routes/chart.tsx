import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { Page, Section } from "@/catalog/section";
import {
  acceptanceConfig,
  accessConfig,
  agentKeys,
  agents,
  type Consumer,
  consumers,
  consumerTotal,
  creditsByModel,
  dailyCredits,
  dayLabel,
  modelConfig,
  monthlyAccess,
  originConfig,
  weeklyAcceptance,
  weeklyOrigin,
} from "@/catalog/usage";
import {
  BreakdownBar,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  SeriesLegend,
  StatTile,
  chartAxis,
  chartBarRadius,
  chartGap,
  useChartAnimation,
} from "@/ui/chart";
import { SegmentedControl } from "@/ui/segmented";
import { type Column, DataTable, type Sort, sortRows } from "@/ui/table";

export const Route = createFileRoute("/chart")({ component: ChartPage });

const number = (value: number) => value.toLocaleString("en-US");
const compact = (value: number) =>
  value >= 10_000 ? `${Math.round(value / 1000)}K` : value.toLocaleString("en-US");
const percent = (value: number) => `${value}%`;
const r = chartBarRadius;

function ChartPage() {
  return (
    <Page title="Chart">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile
          label="AI credits used"
          value="25,390"
          delta={{ value: "+18%", direction: "up", good: false, period: "vs November" }}
          trend={[14, 15, 13, 17, 16, 18, 17, 19, 21, 20, 23, 25]}
        />
        <StatTile
          label="Active AI consumers"
          value="42"
          delta={{ value: "−4", direction: "down", good: false, period: "vs November" }}
          trend={[21, 26, 31, 37, 46, 42]}
        />
        <StatTile
          label="AI contribution rate"
          value="38%"
          delta={{ value: "+5 pt", direction: "up", good: true, period: "vs last quarter" }}
          trend={[24, 27, 29, 31, 33, 32, 35, 36, 38]}
        />
        <StatTile
          label="AI code acceptance"
          value="71%"
          delta={{ value: "−3 pt", direction: "down", good: false, period: "vs last week" }}
          trend={[58, 61, 60, 64, 66, 65, 69, 70, 68, 72, 74, 71]}
        />
      </div>
      <CreditsByAgent />
      <div className="grid gap-4 lg:grid-cols-2">
        <AccessAndUsage />
        <CreditsByModel />
      </div>
      <CodeOrigin />
      <Acceptance />
      <TopConsumers />
      <ConsumptionReport />
    </Page>
  );
}

const ranges = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

function CreditsByAgent() {
  const animate = useChartAnimation();
  const [range, setRange] = useState("14");
  const data = dailyCredits.slice(-Number(range));
  const total = data.reduce((sum, d) => sum + agentKeys.reduce((s, k) => s + d[k], 0), 0);
  return (
    <Section title="Stacked bars · AI credit consumption by agent">
      <div className="grid w-full gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            aria-label="Time range"
            value={range}
            onValueChange={setRange}
            options={ranges}
          />
          <span className="text-sm text-muted">
            <span className="font-medium text-fg tabular-nums">{number(total)}</span> credits
          </span>
        </div>
        <ChartContainer
          config={agents}
          aria-label="AI credits by agent per day"
          className="aspect-auto h-64"
        >
          <BarChart data={data} margin={{ right: 0, top: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" tickFormatter={dayLabel} minTickGap={24} {...chartAxis} />
            <YAxis tickFormatter={compact} width={48} {...chartAxis} />
            <ChartTooltip
              content={<ChartTooltipContent total labelFormatter={(l) => dayLabel(String(l))} />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            {agentKeys.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="credits"
                fill={`var(--color-${key})`}
                maxBarSize={24}
                radius={i === agentKeys.length - 1 ? [r, r, 0, 0] : 0}
                isAnimationActive={animate}
                {...chartGap}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </div>
    </Section>
  );
}

function AccessAndUsage() {
  const animate = useChartAnimation();
  return (
    <Section title="Grouped bars · AI access and usage">
      <ChartContainer config={accessConfig} aria-label="AI access and active consumers per month">
        <BarChart data={monthlyAccess} barGap={2} margin={{ right: 0, top: 4 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" {...chartAxis} />
          <YAxis width={48} {...chartAxis} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          {(["access", "active"] as const).map((key) => (
            <Bar
              key={key}
              dataKey={key}
              fill={`var(--color-${key})`}
              maxBarSize={20}
              radius={[r, r, 0, 0]}
              isAnimationActive={animate}
            />
          ))}
        </BarChart>
      </ChartContainer>
    </Section>
  );
}

function CreditsByModel() {
  const animate = useChartAnimation();
  const total = creditsByModel.reduce((sum, d) => sum + d.credits, 0);
  return (
    <Section title="Donut · AI credits by model, December">
      <ChartContainer
        config={modelConfig}
        aria-label="AI credits by model"
        className="aspect-video"
      >
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="model" hideLabel />} />
          <Pie
            data={creditsByModel}
            dataKey="credits"
            nameKey="model"
            innerRadius="58%"
            outerRadius="82%"
            cornerRadius={4}
            stroke="var(--chart-surface)"
            strokeWidth={2}
            isAnimationActive={animate}
          >
            <Label
              position="center"
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null;
                const { cx = 0, cy = 0 } = viewBox;
                return (
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={cx} y={cy - 6} className="fill-fg text-lg font-semibold">
                      {compact(total)}
                    </tspan>
                    <tspan x={cx} y={cy + 14} className="fill-muted text-xs">
                      credits
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
          <ChartLegend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            content={<ChartLegendContent nameKey="model" className="grid justify-start" />}
          />
        </PieChart>
      </ChartContainer>
    </Section>
  );
}

function CodeOrigin() {
  const animate = useChartAnimation();
  return (
    <Section title="Stacked area · Committed lines by origin, weekly">
      <ChartContainer
        config={originConfig}
        aria-label="Committed lines, AI and human, per week"
        className="aspect-auto h-60"
      >
        <AreaChart data={weeklyOrigin} margin={{ right: 8, top: 4 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="week" minTickGap={24} {...chartAxis} />
          <YAxis tickFormatter={compact} width={48} {...chartAxis} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" total />} />
          <ChartLegend content={<ChartLegendContent />} />
          {(["human", "ai"] as const).map((key) => (
            <Area
              key={key}
              dataKey={key}
              type="monotone"
              stackId="origin"
              stroke={`var(--color-${key})`}
              strokeWidth={2}
              fill={`var(--color-${key})`}
              fillOpacity={0.12}
              activeDot={{ r: 4, stroke: "var(--chart-surface)", strokeWidth: 2 }}
              isAnimationActive={animate}
            />
          ))}
        </AreaChart>
      </ChartContainer>
    </Section>
  );
}

function Acceptance() {
  const animate = useChartAnimation();
  const last = weeklyAcceptance.length - 1;
  return (
    <Section title="Lines · Code acceptance rate, weekly">
      <ChartContainer
        config={acceptanceConfig}
        aria-label="Code acceptance rate per week"
        className="aspect-auto h-60"
      >
        <LineChart data={weeklyAcceptance} margin={{ right: 36, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="week" minTickGap={24} {...chartAxis} />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={percent}
            width={48}
            {...chartAxis}
          />
          <ChartTooltip
            content={<ChartTooltipContent indicator="line" valueFormatter={percent} />}
          />
          <ChartLegend content={<ChartLegendContent indicator="line" />} />
          {(["chat", "editor"] as const).map((key) => (
            <Line
              key={key}
              dataKey={key}
              type="monotone"
              stroke={`var(--color-${key})`}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--chart-surface)", strokeWidth: 2 }}
              isAnimationActive={animate}
            >
              <LabelList
                dataKey={key}
                content={({ x, y, value, index }) =>
                  index === last ? (
                    <text
                      x={Number(x) + 8}
                      y={Number(y)}
                      dominantBaseline="middle"
                      className="fill-fg text-xs font-medium"
                    >
                      {value}%
                    </text>
                  ) : null
                }
              />
            </Line>
          ))}
        </LineChart>
      </ChartContainer>
    </Section>
  );
}

function TopConsumers() {
  const animate = useChartAnimation();
  const data = consumers
    .map((c) => ({ name: c.name, credits: consumerTotal(c) }))
    .toSorted((a, b) => b.credits - a.credits);
  return (
    <Section title="Horizontal bars · Top AI consumers this month">
      <ChartContainer
        config={{ credits: { label: "AI credits", color: "var(--color-chart-1)" } }}
        aria-label="Top AI consumers by credits"
        className="aspect-auto h-56"
      >
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 48 }}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={110} {...chartAxis} />
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          <Bar
            dataKey="credits"
            fill="var(--color-credits)"
            maxBarSize={20}
            radius={[0, r, r, 0]}
            isAnimationActive={animate}
          >
            <LabelList
              dataKey="credits"
              position="right"
              offset={8}
              formatter={(v) => number(Number(v))}
              className="fill-fg text-xs tabular-nums"
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </Section>
  );
}

function ConsumptionReport() {
  const [sort, setSort] = useState<Sort | null>({ key: "credits", direction: "desc" });
  const max = Math.max(...consumers.map(consumerTotal));
  const columns: Column<Consumer>[] = [
    {
      key: "name",
      header: "AI consumer",
      width: "14rem",
      sortValue: (c) => c.name,
      cell: (c) => (
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate">{c.name}</span>
          <span className="truncate text-xs text-muted">{c.email}</span>
        </span>
      ),
    },
    {
      key: "credits",
      header: "AI credits used",
      align: "end",
      width: "8rem",
      sortValue: consumerTotal,
      cell: (c) => <span className="tabular-nums">{number(consumerTotal(c))}</span>,
    },
    {
      key: "breakdown",
      header: "Consumption breakdown",
      cell: (c) => (
        <BreakdownBar
          label={`${c.name}'s AI credits`}
          max={max}
          parts={agentKeys.map((key) => ({
            key,
            label: agents[key].label,
            value: c[key],
            color: agents[key].color,
          }))}
        />
      ),
    },
  ];
  return (
    <Section title="Breakdown bars · AI credit consumption report">
      <div className="grid w-full gap-3">
        <SeriesLegend config={agents} />
        <DataTable
          aria-label="AI credit consumption"
          columns={columns}
          rows={sortRows(consumers, columns, sort)}
          rowId={(c) => c.id}
          sort={sort}
          onSortChange={setSort}
        />
      </div>
    </Section>
  );
}
