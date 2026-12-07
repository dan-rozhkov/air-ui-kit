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
  SeriesLegend,
  useChartAnimation,
} from "@/ui/chart";
import { cn, focusRing } from "@/ui/cn";
import { Gantt } from "@/ui/gantt";
import { ArrowUpRightIcon, CheckIcon, FolderIcon, PullRequestIcon } from "@/ui/icons";
import { ReviewCard } from "@/ui/review-card";
import { StatusIcon, statusColors, type WorkStatus } from "@/ui/status-icon";
import { SegmentedControl } from "@/ui/segmented";

export const Route = createFileRoute("/overview")({ component: OverviewPage });

const counts: { status: WorkStatus; value: number }[] = [
  { status: "needs", value: 5 },
  { status: "review", value: 1 },
  { status: "progress", value: 2 },
  { status: "queued", value: 2 },
  { status: "snoozed", value: 3 },
  { status: "done", value: 12 },
];

const needsYou: { title: string; note: string; end: ReactNode; to: ScreenPath }[] = [
  {
    title: "Pick where to round the discount",
    note: "Claude asked · 36 min ago",
    end: <OwnerMark owner={{ agent: "Claude" }} />,
    to: "/schedule",
  },
  {
    title: "Approve merging shop-api #312",
    note: "Merge approval · checks passed",
    end: <Badge tone="error">Today</Badge>,
    to: "/inbox",
  },
  {
    title: "Check the delay email copy",
    note: "Claude · deliverable review",
    end: <OwnerMark owner={{ agent: "Claude" }} />,
    to: "/review",
  },
  {
    title: "Let Codex run Gradle in Docker",
    note: "Permission · waits 3 hours",
    end: <Badge tone="warning">3h</Badge>,
    to: "/inbox",
  },
  {
    title: "Confirm the rotation window for staging",
    note: "Payments API keys · before rotation",
    end: <Badge>staging</Badge>,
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

const totalHours = agentHours.reduce(
  (sum, d) => sum + agentKeys.reduce((day, key) => day + d[key], 0),
  0,
);
const mergedCount = pullRequests.reduce((sum, d) => sum + d.merged, 0);
const openedCount = pullRequests.reduce((sum, d) => sum + d.opened, 0);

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
        "flex min-h-0 flex-col rounded-lg border border-separator bg-panel p-pad-lg",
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

/** A figure on the top row: a label, a big number with its unit, and one line of context. */
function Stat({
  label,
  value,
  unit,
  note,
  to,
  action,
}: {
  label: string;
  value: ReactNode;
  unit: string;
  note: ReactNode;
  to?: ScreenPath;
  action: string;
}) {
  return (
    <section
      aria-label={label}
      className="flex min-w-0 flex-col rounded-lg border border-separator bg-panel p-pad-lg"
    >
      <div className="-mt-1 flex items-center gap-3">
        <h2 className="text-sm font-medium">{label}</h2>
        {to ? (
          <ScreenLink
            to={to}
            aria-label={action}
            className={cn(openArrow, "-my-1 -mr-1.5 ml-auto")}
          >
            <ArrowUpRightIcon />
          </ScreenLink>
        ) : (
          <button
            type="button"
            aria-label={action}
            className={cn(openArrow, "-my-1 -mr-1.5 ml-auto")}
          >
            <ArrowUpRightIcon />
          </button>
        )}
      </div>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
          {value}
        </span>
        <span className="text-sm text-muted">{unit}</span>
      </p>
      <p className="mt-1 truncate text-sm text-muted">{note}</p>
    </section>
  );
}

/** Tasks by status as one bar, each status its share of the width. */
function StatusBar() {
  const total = counts.reduce((sum, c) => sum + c.value, 0);
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="flex h-1.5 w-24 gap-0.5 overflow-hidden rounded-full">
        {counts.map((c) => (
          <span
            key={c.status}
            className="h-full"
            style={{
              width: `${(c.value / total) * 100}%`,
              background: statusColors[c.status],
            }}
          />
        ))}
      </span>
      <b className="font-medium text-fg tabular-nums">12</b> done
    </span>
  );
}

function AgentTime() {
  const animate = useChartAnimation();
  const last = agentKeys.at(-1);
  return (
    <Card title="Agent hours per day" action="Open usage">
      <ChartContainer
        config={agentConfig}
        aria-label="Agent hours per day"
        className="aspect-auto min-h-0 flex-1"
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
  return (
    <Card title="Pull requests per day" action="Open pull requests">
      <ChartContainer
        config={pullConfig}
        aria-label="Pull requests opened and merged per day"
        className="aspect-auto min-h-0 flex-1"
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
              type="linear"
              stroke={`var(--color-${key})`}
              strokeWidth={2}
              dot={{ r: 2.5, strokeWidth: 0, fill: `var(--color-${key})` }}
              activeDot={{
                r: 4,
                stroke: "var(--chart-surface)",
                strokeWidth: 2,
              }}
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
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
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
                  Tasks <span className="text-muted">13</span>
                </>
              ),
            },
            { value: "files", label: "Files" },
          ]}
        />
        <Button render={<ScreenLink to="/new-task" />} className="ml-auto">
          New task
        </Button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-12 grid-rows-[auto_minmax(min-content,auto)_minmax(min-content,1fr)] gap-3 overflow-auto px-3 pb-3">
        <div className="col-span-3">
          <Stat
            label="Tasks"
            value={counts.reduce((sum, c) => sum + c.value, 0)}
            unit="this week"
            note={<StatusBar />}
            to="/schedule"
            action="Open all tasks"
          />
        </div>
        <div className="col-span-3">
          <Stat
            label="Needs you"
            value={5}
            unit="asks"
            note="1 due today, 1 in 3 hours"
            to="/inbox"
            action="Open the inbox"
          />
        </div>
        <div className="col-span-3">
          <Stat
            label="Agent time"
            value={totalHours}
            unit="hours"
            note="Claude 13, Codex 5.5, Junie 2.5"
            action="Open usage"
          />
        </div>
        <div className="col-span-3">
          <Stat
            label="Pull requests"
            value={mergedCount}
            unit="merged"
            note={`${openedCount} opened, last 7 days`}
            action="Open pull requests"
          />
        </div>
        <Card
          title="Today"
          action="Open the timeline"
          to="/schedule"
          className="col-span-8 overflow-hidden pb-0"
        >
          <div className="-mx-pad-lg border-t border-separator">
            <Gantt
              aria-label="Steps today"
              from={t(11, 50)}
              to={t(20, 20)}
              now={NOW}
              steps={steps.map((step) => ({
                ...step,
                owner: <OwnerMark owner={step.owner} />,
              }))}
            />
          </div>
        </Card>
        <ReviewCard
          className="col-span-4 min-h-0 bg-panel"
          source={{
            icon: <PullRequestIcon />,
            label: "Ship the cart API timeout fix",
          }}
          kind="Merge approval"
          kindIcon={<Badge tone="error">Today</Badge>}
          title="Merge shop-api #312 into main"
          description="Raises the cart API timeout to 8 s and retries once."
          actions={<AskActions ready={verdict !== null} />}
        >
          <ul aria-label="Checks" className="grid text-sm">
            {checks.map((check) => (
              <li key={check.name} className="flex h-8 items-center gap-2.5">
                <CheckIcon className="text-success" />
                {check.name}
                <span className="ml-auto text-muted">{check.detail}</span>
              </li>
            ))}
          </ul>
          <AnswerList
            answers={["Merge into main", "Request changes"]}
            value={verdict}
            onValueChange={setVerdict}
            other="What should change?"
          />
        </ReviewCard>
        <Card title="Needs you" action="Open the inbox" to="/inbox" className="col-span-4">
          <ul aria-label="Needs you" className="-mx-2 -mb-2 grid">
            {needsYou.map((item) => (
              <li key={item.title}>
                <ScreenLink
                  to={item.to}
                  className={cn(
                    "flex h-13 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm hover:bg-hover",
                    focusRing,
                  )}
                >
                  <StatusIcon status="needs" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate">{item.title}</span>
                    <span className="truncate text-xs text-muted">{item.note}</span>
                  </span>
                  {item.end}
                </ScreenLink>
              </li>
            ))}
          </ul>
        </Card>
        <div className="col-span-4 grid min-h-0">
          <AgentTime />
        </div>
        <div className="col-span-4 grid min-h-0">
          <PullRequests />
        </div>
      </div>
    </section>
  );
}

function OverviewPage() {
  return (
    <ScreenPage title="Project overview screen" testId="overview-screen" width={1536} height={960}>
      <AirRail active="projects" />
      <OverviewPanel />
      <SideToolbar panel={{ label: "Details", shown: false, onShownChange: () => {} }} />
    </ScreenPage>
  );
}
