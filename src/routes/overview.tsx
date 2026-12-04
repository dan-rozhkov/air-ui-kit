import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage, type ScreenPath } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { NOW, OwnerMark, steps, t } from "@/catalog/schedule";
import { AnswerList, AskActions, HeaderDivider } from "@/catalog/work";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  chartAxis,
  chartBarRadius,
  chartGap,
  CountTable,
  DayColumns,
  SeriesLegend,
  useChartAnimation,
} from "@/ui/chart";
import { cn, focusRing } from "@/ui/cn";
import { Gantt } from "@/ui/gantt";
import { ArrowUpRightIcon, CheckIcon, FolderIcon, PullRequestIcon } from "@/ui/icons";
import { ReviewCard } from "@/ui/review-card";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { SegmentedControl } from "@/ui/segmented";

export const Route = createFileRoute("/overview")({ component: OverviewPage });

const week = [
  { label: "Fri", value: 2 },
  { label: "Sat", value: 0 },
  { label: "Sun", value: 0 },
  { label: "Mon", value: 4 },
  { label: "Tue", value: 3 },
  { label: "Wed", value: 1 },
  { label: "Thu", value: 2, current: true },
];

const counts: { status: WorkStatus; value: number }[] = [
  { status: "needs", value: 5 },
  { status: "review", value: 1 },
  { status: "progress", value: 2 },
  { status: "queued", value: 2 },
  { status: "snoozed", value: 1 },
  { status: "done", value: 12 },
];

const needsYou: { title: string; end: ReactNode; to: ScreenPath }[] = [
  {
    title: "Pick a rounding rule for refunds",
    end: <OwnerMark owner={{ agent: "Claude" }} />,
    to: "/schedule",
  },
  { title: "Approve merging shop-api #312", end: <Badge tone="error">Today</Badge>, to: "/inbox" },
  {
    title: "Check the delay email copy",
    end: <OwnerMark owner={{ agent: "Claude" }} />,
    to: "/review",
  },
  { title: "Let Codex run npm ci in Docker", end: <Badge tone="warning">3h</Badge>, to: "/inbox" },
  {
    title: "Confirm the key rotation window",
    end: <OwnerMark owner={{ person: "Mira Holm" }} />,
    to: "/inbox",
  },
];

/** Hours each agent worked per day; the same week as the completed columns. */
const agentHours = [
  { day: "Fri", Claude: 2.5, Codex: 1, Junie: 0.5 },
  { day: "Sat", Claude: 0, Codex: 0, Junie: 0 },
  { day: "Sun", Claude: 0.5, Codex: 0, Junie: 0 },
  { day: "Mon", Claude: 3.5, Codex: 1.5, Junie: 1 },
  { day: "Tue", Claude: 3, Codex: 1, Junie: 0.5 },
  { day: "Wed", Claude: 1.5, Codex: 0.5, Junie: 0.5 },
  { day: "Thu", Claude: 2, Codex: 1.5, Junie: 0 },
];

const agentConfig = {
  Claude: { label: "Claude", color: "var(--color-chart-1)" },
  Codex: { label: "Codex", color: "var(--color-chart-2)" },
  Junie: { label: "Junie", color: "var(--color-chart-3)" },
} satisfies ChartConfig;
const agentKeys = Object.keys(agentConfig) as (keyof typeof agentConfig)[];

/** Pull requests opened and merged per day; the same week again. */
const pullRequests = [
  { day: "Fri", opened: 2, merged: 1 },
  { day: "Sat", opened: 0, merged: 0 },
  { day: "Sun", opened: 1, merged: 0 },
  { day: "Mon", opened: 4, merged: 2 },
  { day: "Tue", opened: 3, merged: 3 },
  { day: "Wed", opened: 1, merged: 2 },
  { day: "Thu", opened: 2, merged: 1 },
];

const pullConfig = {
  opened: { label: "Opened", color: "var(--color-chart-1)" },
  merged: { label: "Merged", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

const checks = [
  { name: "Unit tests", detail: "412 passed" },
  { name: "Checkout e2e", detail: "38 passed" },
  { name: "Code review", detail: "Mira Holm approved" },
];

const openArrow = cn(
  "grid size-control shrink-0 place-items-center rounded-full bg-hover text-fg transition-colors hover:bg-pressed motion-reduce:transition-none",
  focusRing,
);

/** A card on the overview: a heading line with an open arrow, then its content. */
function Card({
  title,
  action,
  to,
  children,
  className,
}: {
  title: ReactNode;
  action?: string;
  /** Where the open arrow goes, where the kit has that screen. */
  to?: ScreenPath;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={typeof title === "string" ? title : undefined}
      className={cn(
        "flex min-h-0 flex-col rounded-lg border border-separator bg-card p-pad-lg",
        className,
      )}
    >
      <div className="-mt-1 mb-4 flex shrink-0 items-center gap-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {action && to ? (
          <ScreenLink
            to={to}
            aria-label={action}
            className={cn(openArrow, "-my-1 -mr-1.5 ml-auto")}
          >
            <ArrowUpRightIcon />
          </ScreenLink>
        ) : action ? (
          <button
            type="button"
            aria-label={action}
            className={cn(openArrow, "-my-1 -mr-1.5 ml-auto")}
          >
            <ArrowUpRightIcon />
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function TaskStats() {
  const total = counts.reduce((sum, c) => sum + c.value, 0);
  return (
    <section
      aria-label="Tasks this week"
      className="flex min-h-0 flex-col rounded-lg border border-separator bg-card p-pad-lg"
    >
      <div className="flex items-start gap-3">
        <p className="flex items-baseline gap-2">
          <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
            {total}
          </span>
          <span className="text-lg text-muted">tasks</span>
        </p>
        <ScreenLink
          to="/schedule"
          aria-label="Open all tasks"
          className={cn(openArrow, "-mr-1.5 ml-auto")}
        >
          <ArrowUpRightIcon />
        </ScreenLink>
      </div>
      <p className="mt-1 text-sm text-muted">
        <b className="font-medium text-fg tabular-nums">12</b> completed, last 7 days
      </p>
      <DayColumns aria-label="Completed tasks per day" days={week} height={120} className="mt-6" />
      <CountTable
        caption="Tasks by status"
        columns={["Status", "Task count"]}
        className="mt-auto pt-5"
        rows={counts.map((c) => ({
          key: c.status,
          label: statusLabels[c.status],
          value: c.value,
          icon: <StatusIcon status={c.status} />,
        }))}
      />
    </section>
  );
}

function AgentTime() {
  const animate = useChartAnimation();
  const total = agentHours.reduce(
    (sum, d) => sum + agentKeys.reduce((day, key) => day + d[key], 0),
    0,
  );
  const last = agentKeys.at(-1);
  return (
    <Card title="Agent time" action="Open usage">
      <p className="-mt-1 flex items-baseline gap-2">
        <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
          {total}
        </span>
        <span className="text-sm text-muted">hours, last 7 days</span>
      </p>
      <ChartContainer
        config={agentConfig}
        aria-label="Agent hours per day"
        className="mt-4 aspect-auto min-h-0 flex-1"
      >
        <BarChart data={agentHours} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" {...chartAxis} />
          <YAxis width={28} tickCount={4} {...chartAxis} />
          <ChartTooltip content={<ChartTooltipContent total />} />
          {agentKeys.map((key) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="hours"
              fill={`var(--color-${key})`}
              maxBarSize={28}
              radius={key === last ? [chartBarRadius, chartBarRadius, 0, 0] : 0}
              isAnimationActive={animate}
              {...chartGap}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <SeriesLegend config={agentConfig} className="mt-3" />
    </Card>
  );
}

function PullRequests() {
  const animate = useChartAnimation();
  const merged = pullRequests.reduce((sum, d) => sum + d.merged, 0);
  return (
    <Card title="Pull requests" action="Open pull requests">
      <p className="-mt-1 flex items-baseline gap-2">
        <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
          {merged}
        </span>
        <span className="text-sm text-muted">merged, last 7 days</span>
      </p>
      <ChartContainer
        config={pullConfig}
        aria-label="Pull requests opened and merged per day"
        className="mt-4 aspect-auto min-h-0 flex-1"
      >
        <LineChart data={pullRequests} margin={{ left: 0, right: 12, top: 4, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" interval={0} {...chartAxis} />
          <YAxis width={28} domain={[0, 4]} ticks={[0, 2, 4]} {...chartAxis} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
          {(["opened", "merged"] as const).map((key) => (
            <Line
              key={key}
              dataKey={key}
              type="monotone"
              stroke={`var(--color-${key})`}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: "var(--chart-surface)", strokeWidth: 2 }}
              isAnimationActive={animate}
            />
          ))}
        </LineChart>
      </ChartContainer>
      <SeriesLegend config={pullConfig} indicator="line" className="mt-3" />
    </Card>
  );
}

function OverviewPanel() {
  const [section, setSection] = useState("overview");
  const [verdict, setVerdict] = useState<number | null>(null);
  return (
    <section
      aria-label="Project"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 px-2.5">
          <FolderIcon className="text-muted" />
          shop-api
        </Button>
        <HeaderDivider />
        <SegmentedControl
          aria-label="Project sections"
          value={section}
          onValueChange={setSection}
          options={[
            { value: "overview", label: "Overview" },
            {
              value: "tasks",
              label: (
                <>
                  Tasks <span className="text-muted">23</span>
                </>
              ),
            },
            { value: "files", label: "Files" },
          ]}
        />
        <Button className="ml-auto">New task</Button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-[380px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-3 px-3 pb-3">
        <div className="row-span-2 grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-3">
          <TaskStats />
          <Card title="Needs you" action="Open the inbox" to="/inbox">
            <ul aria-label="Needs you" className="-mx-2 -mb-2 grid">
              {needsYou.map((item) => (
                <li key={item.title}>
                  <ScreenLink
                    to={item.to}
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm hover:bg-hover",
                      focusRing,
                    )}
                  >
                    <StatusIcon status="needs" />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    {item.end}
                  </ScreenLink>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card
          title="Today"
          action="Open the timeline"
          to="/schedule"
          className="col-span-3 overflow-hidden pb-0"
        >
          <div className="-mx-pad-lg border-t border-separator">
            <Gantt
              aria-label="Steps today"
              from={t(11, 50)}
              to={t(19, 40)}
              now={NOW}
              steps={steps.map((step) => ({ ...step, owner: <OwnerMark owner={step.owner} /> }))}
            />
          </div>
        </Card>
        <ReviewCard
          className="min-h-0"
          source={{ icon: <PullRequestIcon />, label: "Ship the cart API timeout fix" }}
          kind="Merge approval"
          kindIcon={<Badge tone="error">Today</Badge>}
          title="Merge shop-api #312 into main"
          description="Raises the cart API timeout to 8 s and retries once."
          actions={<AskActions ready={verdict !== null} />}
        >
          <div className="grid gap-1">
            <h4 className="text-xs font-medium text-muted">Checks</h4>
            <ul aria-label="Checks" className="grid text-sm">
              {checks.map((check) => (
                <li key={check.name} className="flex h-8 items-center gap-2.5">
                  <CheckIcon className="text-success" />
                  {check.name}
                  <span className="ml-auto text-muted">{check.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          <AnswerList
            answers={["Merge into main", "Request changes"]}
            value={verdict}
            onValueChange={setVerdict}
            other="What should change?"
          />
        </ReviewCard>
        <AgentTime />
        <PullRequests />
      </div>
    </section>
  );
}

function OverviewPage() {
  return (
    <ScreenPage title="Project overview screen" testId="overview-screen">
      <AirRail active="projects" />
      <OverviewPanel />
      <SideToolbar panel={{ label: "Details", shown: false, onShownChange: () => {} }} />
    </ScreenPage>
  );
}
