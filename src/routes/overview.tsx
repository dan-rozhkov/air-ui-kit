import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { NOW, OwnerMark, steps, t } from "@/catalog/schedule";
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
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronRightIcon,
  FileIcon,
  FolderIcon,
  PullRequestIcon,
} from "@/ui/icons";
import { ReviewCard } from "@/ui/review-card";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { Tabs, TabsList, TabsTab } from "@/ui/tabs";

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

const needsYou: { title: string; end: ReactNode }[] = [
  { title: "Pick a rounding rule for refunds", end: <OwnerMark owner={{ agent: "Claude" }} /> },
  { title: "Approve merging shop-api #312", end: <Badge tone="error">Today</Badge> },
  { title: "Check the delay email copy", end: <OwnerMark owner={{ agent: "Claude" }} /> },
  { title: "Let Codex run npm ci in Docker", end: <Badge tone="warning">3h</Badge> },
  { title: "Confirm the key rotation window", end: <OwnerMark owner={{ person: "Mira Holm" }} /> },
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

const checks = [
  { name: "Unit tests", detail: "412 passed" },
  { name: "Checkout e2e", detail: "38 passed" },
  { name: "Code review", detail: "Mira Holm approved" },
];

const files = [
  { path: "cart/CartClient.kt", added: 46, removed: 6 },
  { path: "cart/CartClientTest.kt", added: 21, removed: 4 },
];

const openArrow = cn(
  "grid size-control shrink-0 place-items-center rounded-full bg-hover text-fg transition-colors hover:bg-pressed motion-reduce:transition-none",
  focusRing,
);

/** A card on the overview: a heading line with an open arrow, then its content. */
function Card({
  title,
  action,
  children,
  className,
}: {
  title: ReactNode;
  action?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={typeof title === "string" ? title : undefined}
      className={cn("flex min-h-0 flex-col rounded-lg border border-separator p-pad-lg", className)}
    >
      <div className="-mt-1 mb-4 flex shrink-0 items-center gap-3">
        <h2 className="text-sm font-medium">{title}</h2>
        {action ? (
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
      className="flex min-h-0 flex-col rounded-lg border border-separator p-pad-lg"
    >
      <div className="flex items-start gap-3">
        <p className="flex items-baseline gap-2">
          <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">
            {total}
          </span>
          <span className="text-lg text-muted">tasks</span>
        </p>
        <button
          type="button"
          aria-label="Open all tasks"
          className={cn(openArrow, "-mr-1.5 ml-auto")}
        >
          <ArrowUpRightIcon />
        </button>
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

function OverviewPanel() {
  return (
    <section
      aria-label="Project"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-separator px-pad">
        <nav aria-label="Breadcrumbs" className="flex min-w-0 items-center gap-2 text-sm">
          <FolderIcon className="text-muted" />
          <span className="text-muted">Projects</span>
          <ChevronRightIcon className="size-3.5 text-muted" />
          <span aria-current="page" className="font-medium">
            shop-api
          </span>
        </nav>
        <Tabs defaultValue="overview" className="ml-4">
          <TabsList variant="pill" aria-label="Project sections">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="tasks">
              Tasks <span className="ml-1.5 text-muted">23</span>
            </TabsTab>
            <TabsTab value="files">Files</TabsTab>
          </TabsList>
        </Tabs>
        <Button variant="primary" className="ml-auto">
          New task
        </Button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-[380px_minmax(0,1fr)_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-3 p-3">
        <div className="row-span-2 grid min-h-0 grid-rows-[minmax(0,1fr)_auto] gap-3">
          <TaskStats />
          <Card title="Needs you" action="Open the inbox">
            <ul aria-label="Needs you" className="-mx-2 -mb-2 grid">
              {needsYou.map((item) => (
                <li key={item.title}>
                  <button
                    type="button"
                    className={cn(
                      "flex h-10 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm hover:bg-hover",
                      focusRing,
                    )}
                  >
                    <StatusIcon status="needs" />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    {item.end}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card title="Today" action="Open the timeline" className="col-span-2 overflow-hidden pb-0">
          <div className="-mx-pad-lg border-t border-separator">
            <Gantt
              aria-label="Steps today"
              from={t(11, 50)}
              to={t(18, 0)}
              now={NOW}
              listWidth={240}
              steps={steps
                .slice(0, 6)
                .map((step) => ({ ...step, owner: <OwnerMark owner={step.owner} /> }))}
            />
          </div>
        </Card>
        <ReviewCard
          className="min-h-0 bg-transparent"
          source={{ icon: <PullRequestIcon />, label: "Ship the cart API timeout fix" }}
          kind="Merge approval"
          kindIcon={<Badge tone="error">Today</Badge>}
          title="Merge shop-api #312 into main"
          description="Raises the cart API timeout to 8 s and retries once."
          actions={
            <>
              <Button>Request changes</Button>
              <Button variant="primary">Approve</Button>
            </>
          }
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
          <div className="grid gap-1">
            <h4 className="text-xs font-medium text-muted">Files changed</h4>
            <ul aria-label="Files changed" className="grid text-sm">
              {files.map((file) => (
                <li key={file.path} className="flex h-8 items-center gap-2.5">
                  <FileIcon className="text-muted" />
                  <span className="min-w-0 truncate">{file.path}</span>
                  <span className="ml-auto flex gap-2 tabular-nums">
                    <span className="text-success">+{file.added}</span>
                    <span className="text-error">−{file.removed}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </ReviewCard>
        <AgentTime />
      </div>
    </section>
  );
}

function OverviewPage() {
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-lg font-semibold">Project overview screen</h1>
      <div className="overflow-x-auto">
        <div
          data-testid="overview-screen"
          className="flex h-[920px] w-[1480px] gap-2 rounded-lg bg-bg p-2"
        >
          <AirRail active="projects" />
          <OverviewPanel />
          <SideToolbar panel={{ label: "Details", shown: false, onShownChange: () => {} }} />
        </div>
      </div>
    </div>
  );
}
