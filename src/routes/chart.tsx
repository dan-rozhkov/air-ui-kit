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
import { CountTable, DayColumns } from "@/ui/chart";
import { SegmentedControl } from "@/ui/segmented";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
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
      <div className="grid gap-3 sm:grid-cols-2">
        <StatTile
          label="AI contribution rate"
          value="38.4%"
          detail="+2.1 pt, 1,240 AI lines this week"
          trend={[31, 33, 32, 33, 31, 31, 32, 31, 33, 35, 36, 38, 37]}
          color="var(--color-chart-4)"
          href="#code-origin"
        />
        <StatTile
          label="Code acceptance"
          value="71.2%"
          detail="−3.4 pt vs last week"
          trend={[70, 72, 74, 73, 75, 74, 76, 75, 74, 73, 72, 72, 71]}
          color="var(--color-chart-1)"
          href="#acceptance"
        />
        <StatTile
          label="Agent sessions"
          value="1,284"
          detail="+212 vs last week"
          trend={[18, 22, 30, 26, 30, 22, 26, 30, 22, 26, 30, 28, 34]}
          color="var(--color-chart-5)"
          href="#top-consumers"
        />
        <StatTile
          label="AI credits used"
          value="25,390"
          detail="−12% vs November, of 40,000"
          trend={[30, 31, 29, 30, 28, 29, 27, 28, 27, 26, 27, 26, 25]}
          color="var(--color-chart-2)"
          href="#credits"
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
      <WeekColumns />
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
    <Section id="credits" title="Stacked bars · AI credit consumption by agent">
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
    <Section id="code-origin" title="Stacked area · Committed lines by origin, weekly">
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
    <Section id="acceptance" title="Lines · Code acceptance rate, weekly">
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
    <Section id="top-consumers" title="Horizontal bars · Top AI consumers this month">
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

const taskCounts: [WorkStatus, number][] = [
  ["needs", 5],
  ["review", 1],
  ["progress", 2],
  ["queued", 2],
];

function WeekColumns() {
  return (
    <Section title="Day columns and count table · Tasks this week">
      <div className="grid w-full max-w-sm gap-5">
        <DayColumns
          aria-label="Completed tasks per day"
          days={[
            { label: "Fri", value: 2 },
            { label: "Sat", value: 0 },
            { label: "Sun", value: 0 },
            { label: "Mon", value: 4 },
            { label: "Tue", value: 3 },
            { label: "Wed", value: 1 },
            { label: "Thu", value: 2, current: true },
          ]}
        />
        <CountTable
          caption="Open tasks by status"
          columns={["Status", "Task count"]}
          rows={taskCounts.map(([status, value]) => ({
            key: status,
            label: statusLabels[status],
            value,
            icon: <StatusIcon status={status} />,
          }))}
        />
      </div>
    </Section>
  );
}
