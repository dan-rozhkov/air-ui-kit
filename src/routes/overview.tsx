import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage, type ScreenPath } from "@/catalog/screen";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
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
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  EyeOffIcon,
  FolderIcon,
  MoreIcon,
  PullRequestIcon,
  SlidersIcon,
} from "@/ui/icons";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/ui/menu";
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

/** A card on the overview: a heading line with its menu and an open arrow, then its content. */
function Card({
  title,
  action,
  to,
  menu,
  children,
  className,
}: {
  title: ReactNode;
  action?: string;
  /** Where the open arrow goes, where the kit has that screen. */
  to?: ScreenPath;
  /** The widget menu: move and hide. */
  menu?: ReactNode;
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
      <header className="-mt-1 mb-4 flex shrink-0 items-center gap-1">
        <h2 className="mr-2 text-sm font-medium">{title}</h2>
        <span className="-my-1 -mr-1.5 ml-auto flex items-center gap-1">
          {menu}
          <OpenArrow action={action} to={to} />
        </span>
      </header>
      {children}
    </section>
  );
}

/** The round arrow that opens the widget's screen; a plain button where the kit has none. */
function OpenArrow({ action, to }: { action?: string; to?: ScreenPath }) {
  if (!action) return null;
  return to ? (
    <ScreenLink to={to} aria-label={action} className={openArrow}>
      <ArrowUpRightIcon />
    </ScreenLink>
  ) : (
    <button type="button" aria-label={action} className={openArrow}>
      <ArrowUpRightIcon />
    </button>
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
  menu,
}: {
  label: string;
  value: ReactNode;
  unit: string;
  note: ReactNode;
  to?: ScreenPath;
  action: string;
  menu?: ReactNode;
}) {
  return (
    <section
      aria-label={label}
      className="flex min-w-0 flex-col rounded-lg border border-separator bg-panel p-pad-lg"
    >
      <header className="-mt-1 flex items-center gap-1">
        <h2 className="mr-2 text-sm font-medium">{label}</h2>
        <span className="-my-1 -mr-1.5 ml-auto flex items-center gap-1">
          {menu}
          <OpenArrow action={action} to={to} />
        </span>
      </header>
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

function AgentTime({ menu }: { menu: ReactNode }) {
  const animate = useChartAnimation();
  const last = agentKeys.at(-1);
  return (
    <Card title="Agent hours per day" action="Open usage" menu={menu} className="min-h-64">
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

function PullRequests({ menu }: { menu: ReactNode }) {
  const animate = useChartAnimation();
  return (
    <Card
      title="Pull requests per day"
      action="Open pull requests"
      menu={menu}
      className="min-h-64"
    >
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

/** A widget on the overview: its name in the menus, its width of 12 columns, and its body. */
type Widget = {
  id: string;
  label: string;
  span: 3 | 4 | 8;
  /** A stat tile: its row takes its height and does not stretch. */
  stat?: boolean;
  render: (menu: ReactNode) => ReactNode;
};

const spans = { 3: "col-span-3", 4: "col-span-4", 8: "col-span-8" } as const;

/** Moves `id` to where `target` is, before it when coming from later and after it when from earlier. */
function moveTo(order: string[], id: string, target: string) {
  const to = order.indexOf(target);
  const next = order.filter((item) => item !== id);
  next.splice(to, 0, id);
  return next;
}

/**
 * Rows the grid will place the widgets in, left to right and wrapping, so stat rows keep
 * their height and the last row with a chart or list takes what is left of the panel.
 */
function rowTemplate(visible: Widget[]) {
  const rows: Widget[][] = [];
  let used = 12;
  for (const widget of visible) {
    if (used + widget.span > 12) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)?.push(widget);
    used += widget.span;
  }
  const fill = rows.findLastIndex((row) => row.some((widget) => !widget.stat));
  return rows
    .map((row, i) =>
      row.every((widget) => widget.stat)
        ? "min-content"
        : i === fill
          ? "minmax(min-content,1fr)"
          : "minmax(min-content,auto)",
    )
    .join(" ");
}

/** The ⋯ button on a widget: move it one place either way, or hide it. Shows on hover and focus. */
function WidgetMenu({
  label,
  first,
  last,
  onMove,
  onHide,
}: {
  label: string;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
  onHide: () => void;
}) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            icon
            aria-label={`${label} widget options`}
            className="text-muted opacity-0 transition-opacity group-hover/widget:opacity-100 group-has-focus-visible/widget:opacity-100 focus-visible:opacity-100 hover:text-fg data-open:opacity-100 motion-reduce:transition-none"
          />
        }
      >
        <MoreIcon />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem
          value="earlier"
          icon={<ArrowLeftIcon />}
          disabled={first}
          onSelect={() => onMove(-1)}
        >
          Move earlier
        </MenuItem>
        <MenuItem
          value="later"
          icon={<ArrowRightIcon />}
          disabled={last}
          onSelect={() => onMove(1)}
        >
          Move later
        </MenuItem>
        <MenuSeparator />
        <MenuItem value="hide" icon={<EyeOffIcon />} onSelect={onHide}>
          Hide widget
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function OverviewPanel() {
  const [section, setSection] = useState("overview");
  const [verdict, setVerdict] = useState<number | null>(null);

  const widgets: Widget[] = [
    {
      id: "tasks",
      label: "Tasks",
      span: 3,
      stat: true,
      render: (menu) => (
        <Stat
          label="Tasks"
          value={counts.reduce((sum, c) => sum + c.value, 0)}
          unit="this week"
          note={<StatusBar />}
          to="/schedule"
          action="Open all tasks"
          menu={menu}
        />
      ),
    },
    {
      id: "needs-count",
      label: "Needs you",
      span: 3,
      stat: true,
      render: (menu) => (
        <Stat
          label="Needs you"
          value={5}
          unit="asks"
          note="1 due today, 1 in 3 hours"
          to="/inbox"
          action="Open the inbox"
          menu={menu}
        />
      ),
    },
    {
      id: "agent-time",
      label: "Agent time",
      span: 3,
      stat: true,
      render: (menu) => (
        <Stat
          label="Agent time"
          value={totalHours}
          unit="hours"
          note="Claude 13, Codex 5.5, Junie 2.5"
          action="Open usage"
          menu={menu}
        />
      ),
    },
    {
      id: "pull-count",
      label: "Pull requests",
      span: 3,
      stat: true,
      render: (menu) => (
        <Stat
          label="Pull requests"
          value={mergedCount}
          unit="merged"
          note={`${openedCount} opened, last 7 days`}
          action="Open pull requests"
          menu={menu}
        />
      ),
    },
    {
      id: "today",
      label: "Today",
      span: 8,
      render: (menu) => (
        <Card
          title="Today"
          action="Open the timeline"
          to="/schedule"
          menu={menu}
          className="overflow-hidden pb-0"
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
      ),
    },
    {
      id: "merge",
      label: "Merge approval",
      span: 4,
      render: (menu) => (
        <ReviewCard
          className="min-h-0 bg-panel"
          source={{
            icon: <PullRequestIcon />,
            label: "Ship the cart API timeout fix",
          }}
          kind="Merge approval"
          kindIcon={
            <span className="-mr-1.5 flex items-center gap-1">
              <Badge tone="error">Today</Badge>
              {menu}
            </span>
          }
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
      ),
    },
    {
      id: "needs-list",
      label: "Needs you list",
      span: 4,
      render: (menu) => (
        <Card title="Needs you" action="Open the inbox" to="/inbox" menu={menu}>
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
      ),
    },
    {
      id: "agent-hours",
      label: "Agent hours per day",
      span: 4,
      render: (menu) => <AgentTime menu={menu} />,
    },
    {
      id: "pull-requests",
      label: "Pull requests per day",
      span: 4,
      render: (menu) => <PullRequests menu={menu} />,
    },
  ];
  const initial = widgets.map((widget) => widget.id);

  const [order, setOrder] = useState(initial);
  const [hidden, setHidden] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const byId = new Map(widgets.map((widget) => [widget.id, widget]));
  const visible = order.filter((id) => !hidden.includes(id));
  const placed = visible.flatMap((id) => byId.get(id) ?? []);
  const label = (id: string) => byId.get(id)?.label ?? id;
  const widgetsButton = useRef<HTMLButtonElement>(null);

  const move = (id: string, by: -1 | 1) => {
    const at = visible.indexOf(id);
    const neighbour = visible[at + by];
    if (!neighbour) return;
    setOrder(moveTo(order, id, neighbour));
    setSaid(`${label(id)} moved to place ${at + by + 1} of ${visible.length}`);
  };
  const show = (id: string, shown: boolean) => {
    setHidden(shown ? hidden.filter((item) => item !== id) : [...hidden, id]);
    setSaid(`${label(id)} ${shown ? "shown" : "hidden"}`);
  };
  const hide = (id: string) => {
    show(id, false);
    // The widget and its menu button are gone, so focus goes to the Widgets menu that brings it back.
    setTimeout(() => widgetsButton.current?.focus());
  };
  const reset = () => {
    setOrder(initial);
    setHidden([]);
    setSaid("Widgets reset");
  };
  const changed = hidden.length > 0 || order.some((id, i) => id !== initial[i]);

  // A drag starts on a widget's top line, away from its buttons, and moves the widget into
  // the place of the one under the pointer as it passes. Escape puts everything back.
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    from: string[];
    over: string;
    moved: boolean;
  } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  useEffect(() => {
    if (!dragging) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !drag.current) return;
      setOrder(drag.current.from);
      drag.current = null;
      setDragging(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dragging]);

  const grab = (id: string, event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    const handle = event.currentTarget.querySelector("header");
    // The widget menu opens inside the header, so its items are left out along with the buttons.
    const control = target.closest("button, a, input, [role=menu]");
    if (event.button !== 0 || !handle?.contains(target) || control) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, x: event.clientX, y: event.clientY, from: order, over: id, moved: false };
  };
  const pull = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    if (!current.moved) {
      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < 4) return;
      current.moved = true;
      setDragging(current.id);
    }
    const over = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-widget]")?.dataset.widget;
    if (!over || over === current.over) return;
    current.over = over;
    if (over !== current.id) setOrder((now) => moveTo(now, current.id, over));
  };
  const drop = () => {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    setDragging(null);
    if (current.moved) {
      const at = visible.indexOf(current.id);
      setSaid(`${label(current.id)} moved to place ${at + 1} of ${visible.length}`);
    }
  };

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
        <Menu>
          <MenuTrigger
            render={<Button ref={widgetsButton} variant="ghost" className="ml-auto gap-2 px-2.5" />}
          >
            <SlidersIcon className="text-muted" />
            Widgets
            {hidden.length ? <span className="text-muted"> {hidden.length} hidden</span> : null}
          </MenuTrigger>
          <MenuContent align="end">
            {order.map((id) => (
              <MenuCheckboxItem
                key={id}
                value={id}
                checked={!hidden.includes(id)}
                onCheckedChange={(checked) => show(id, checked)}
              >
                {label(id)}
              </MenuCheckboxItem>
            ))}
            <MenuSeparator />
            <MenuItem value="reset" icon={null} disabled={!changed} onSelect={reset}>
              Reset layout
            </MenuItem>
          </MenuContent>
        </Menu>
        <Button render={<ScreenLink to="/new-task" />}>New task</Button>
      </header>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      <div
        className="grid min-h-0 flex-1 grid-cols-12 gap-3 overflow-auto px-3 pb-3"
        style={{ gridTemplateRows: rowTemplate(placed) }}
      >
        {placed.map((widget, i) => (
          <div
            key={widget.id}
            data-widget={widget.id}
            data-dragging={dragging === widget.id ? "" : undefined}
            onPointerDown={(event) => grab(widget.id, event)}
            onPointerMove={pull}
            onPointerUp={drop}
            onPointerCancel={drop}
            className={cn(
              spans[widget.span],
              "group/widget grid min-h-0 min-w-0 rounded-lg transition-opacity duration-100 motion-reduce:transition-none",
              "[&>*>header]:cursor-grab [&>*>header]:touch-none [&>*>header]:select-none data-dragging:cursor-grabbing data-dragging:opacity-50 data-dragging:[&>*>header]:cursor-grabbing",
            )}
          >
            {widget.render(
              <WidgetMenu
                label={widget.label}
                first={i === 0}
                last={i === placed.length - 1}
                onMove={(by) => move(widget.id, by)}
                onHide={() => hide(widget.id)}
              />,
            )}
          </div>
        ))}
        {placed.length === 0 ? (
          <div className="col-span-12 grid place-content-center justify-items-center gap-3 text-sm text-muted">
            All widgets are hidden.
            <Button onClick={reset}>Show all widgets</Button>
          </div>
        ) : null}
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
