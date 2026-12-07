import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { ScreenPage } from "@/catalog/screen";
import {
  type AgentKey,
  accessConfig,
  agentKeys,
  agents,
  consumerTotal,
  dailyAccess,
  dailyCredits,
  dailyLimitHits,
  dayLabel,
  groupCredits,
  groupMembers,
  type LimitHit,
  limitConfig,
  limitHits,
  monthlyAccess,
  monthlyCredits,
  monthlyLimitHits,
  principals,
  rangePeriod,
  rangeScale,
  toolShare,
  topSessions,
  type UsageGroup,
  usageGroups,
  usageRanges,
  usageTools,
} from "@/catalog/usage";
import { HeaderDivider, PanelHeader, Property } from "@/catalog/work";
import { Avatar } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button, buttonClass } from "@/ui/button";
import {
  BreakdownBar,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  SeriesLegend,
  chartAxis,
  chartBarRadius,
  chartGap,
  useChartAnimation,
} from "@/ui/chart";
import { cn, focusRing } from "@/ui/cn";
import {
  BarChartIcon,
  CalendarIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  MailIcon,
  SearchIcon,
  WarningIcon,
} from "@/ui/icons";
import { Input } from "@/ui/input";
import { Select } from "@/ui/select";
import { type Column, DataTable, type Sort, sortRows } from "@/ui/table";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/usage")({ component: UsagePage });

// The Air Teams usage reports: "AI adoption and usage" with its three charts and the
// limit hits, and "Credit consumption", a table of principals or groups whose rows open
// their details on the right. Filters combine; the numbers follow them.

const r = chartBarRadius;
const number = (value: number) => value.toLocaleString("en-US");
const compact = (value: number) =>
  value >= 10_000 ? `${Math.round(value / 1000)}K` : value.toLocaleString("en-US");
const dateLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

const roundButton = cn(
  "grid size-control shrink-0 place-items-center rounded-full bg-hover text-fg transition-colors hover:bg-pressed motion-reduce:transition-none",
  focusRing,
);

/**
 * A widget, as on the project overview: a bordered panel with its name, its controls
 * and a round download button on the heading line, then the chart or table.
 */
function Card({
  title,
  actions,
  children,
  className,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-w-0 flex-col rounded-lg border border-separator bg-panel p-pad-lg",
        className,
      )}
    >
      <header className="-mt-1 mb-4 flex shrink-0 items-center gap-1">
        <h2 className="mr-2 text-sm font-medium">{title}</h2>
        <span className="-my-1 -mr-1.5 ml-auto flex items-center gap-2">
          {actions}
          <Tooltip content="Download CSV">
            <button type="button" aria-label={`Download ${title} as CSV`} className={roundButton}>
              <DownloadIcon />
            </button>
          </Tooltip>
        </span>
      </header>
      {children}
    </section>
  );
}

/** The series of a chart as config, for the legend under it. */
const pick = (keys: readonly AgentKey[]) =>
  Object.fromEntries(keys.map((key) => [key, agents[key]])) as Partial<typeof agents>;

type Filters = { range: string; tool: string; principal: string };

/** How much of the organisation's credits the filters keep. */
function share({ tool, principal }: Filters) {
  const all = principals.reduce((total, p) => total + consumerTotal(p), 0);
  const who = principals.find((p) => p.id === principal);
  return (toolShare[tool] ?? 1) * (who ? consumerTotal(who) / all : 1);
}

const agentOptions = [
  { value: "all", label: "All agents" },
  ...agentKeys.map((key) => ({ value: key, label: agents[key].label })),
];

/** "AI adoption and usage": access, credits and limit hits over the period. */
function Adoption({ filters }: { filters: Filters }) {
  const animate = useChartAnimation();
  const [agent, setAgent] = useState("all");
  const monthly = filters.range === "180";
  const days = Number(filters.range);
  const k = share(filters);
  const who = filters.principal !== "all";
  const x = monthly ? "month" : "date";
  const tick = monthly ? undefined : dayLabel;

  const access = (monthly ? monthlyAccess : dailyAccess.slice(-days)).map((row) => ({
    ...row,
    access: who ? 1 : row.access,
    active: who ? (row.active > 12 ? 1 : 0) : row.active,
  }));
  const keys = agent === "all" ? agentKeys : [agent as AgentKey];
  const source: Record<string, string | number>[] = monthly
    ? monthlyCredits
    : dailyCredits.slice(-days);
  const credits = source.map((row) => {
    const out: Record<string, string | number> = { [x]: row[x] ?? "" };
    for (const key of keys) out[key] = Math.round(Number(row[key]) * k);
    return out;
  });
  const total = credits.reduce(
    (sum, row) => sum + keys.reduce((s, key) => s + Number(row[key]), 0),
    0,
  );
  const hits: Record<string, string | number>[] = monthly
    ? monthlyLimitHits
    : dailyLimitHits.slice(-days);
  const hitMax = Math.max(1, ...hits.map((h) => Number(h.hits)));
  const hitTicks = Array.from({ length: hitMax + 1 }, (_, i) => i).filter(
    (i) => hitMax <= 5 || i % Math.ceil(hitMax / 4) === 0,
  );
  const hitRows = limitHits.filter(
    (h) =>
      (monthly || h.date >= (dailyCredits.at(-days)?.date ?? "")) &&
      (!who || h.name === principals.find((p) => p.id === filters.principal)?.name),
  );

  const hitColumns: Column<LimitHit>[] = [
    {
      key: "name",
      header: "Name",
      width: "14rem",
      sortValue: (h) => h.name,
      cell: (h) => (
        <span className="flex min-w-0 items-center gap-2">
          <Avatar name={h.name} size="sm" />
          <span className="truncate">{h.name}</span>
          {h.createdBy ? <Badge>Service account</Badge> : null}
        </span>
      ),
    },
    {
      key: "email",
      header: "Email or creator",
      cell: (h) => (
        <span className="text-muted">{h.email ?? `Created by ${h.createdBy ?? "—"}`}</span>
      ),
    },
    {
      key: "date",
      header: "Date",
      width: "9rem",
      align: "end",
      sortValue: (h) => h.date,
      cell: (h) => dateLabel(h.date),
    },
  ];
  const [sort, setSort] = useState<Sort | null>({ key: "date", direction: "desc" });

  return (
    <div className="grid grid-cols-12 gap-3">
      <Card
        title="AI credit consumption"
        className="col-span-12"
        actions={
          <>
            <span className="mr-2 text-sm text-muted">
              <span className="font-medium text-fg tabular-nums">{number(total)}</span> credits
            </span>
            <Select
              aria-label="Agent"
              value={agent}
              onValueChange={(v) => setAgent(v ?? "all")}
              options={agentOptions}
            />
          </>
        }
      >
        <ChartContainer
          config={agents}
          aria-label="AI credits by agent"
          className="aspect-auto h-64"
        >
          <BarChart data={credits} margin={{ right: 0, top: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey={x} tickFormatter={tick} minTickGap={24} {...chartAxis} />
            <YAxis tickFormatter={compact} width={48} {...chartAxis} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  total={keys.length > 1}
                  labelFormatter={(l) => (tick ? tick(String(l)) : l)}
                />
              }
            />
            {keys.map((key, i) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="credits"
                fill={`var(--color-${key})`}
                maxBarSize={24}
                radius={i === keys.length - 1 ? [r, r, 0, 0] : 0}
                isAnimationActive={animate}
                {...chartGap}
              />
            ))}
          </BarChart>
        </ChartContainer>
        <SeriesLegend config={pick(keys)} className="mt-3" />
      </Card>
      <Card title="AI access and usage" className="col-span-6">
        <ChartContainer
          config={accessConfig}
          aria-label="Principals with AI access and active AI consumers"
          className="aspect-auto h-56"
        >
          <BarChart data={access} barGap={2} margin={{ right: 0, top: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey={x} tickFormatter={tick} minTickGap={24} {...chartAxis} />
            <YAxis width={40} allowDecimals={false} {...chartAxis} />
            <ChartTooltip
              content={<ChartTooltipContent labelFormatter={(l) => (tick ? tick(String(l)) : l)} />}
            />
            {(["access", "active"] as const).map((key) => (
              <Bar
                key={key}
                dataKey={key}
                fill={`var(--color-${key})`}
                maxBarSize={16}
                radius={[r, r, 0, 0]}
                isAnimationActive={animate}
              />
            ))}
          </BarChart>
        </ChartContainer>
        <SeriesLegend config={accessConfig} className="mt-3" />
      </Card>
      <Card title="Number of AI consumers who hit their AI credit limit" className="col-span-6">
        <ChartContainer
          config={limitConfig}
          aria-label="AI consumers who hit their AI credit limit"
          className="aspect-auto h-56"
        >
          <BarChart data={hits} margin={{ right: 0, top: 4 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey={x} tickFormatter={tick} minTickGap={24} {...chartAxis} />
            <YAxis width={40} domain={[0, hitTicks.at(-1) ?? 1]} ticks={hitTicks} {...chartAxis} />
            <ChartTooltip
              content={<ChartTooltipContent labelFormatter={(l) => (tick ? tick(String(l)) : l)} />}
            />
            <Bar
              dataKey="hits"
              fill="var(--color-hits)"
              maxBarSize={16}
              radius={[r, r, 0, 0]}
              isAnimationActive={animate}
            />
          </BarChart>
        </ChartContainer>
        <SeriesLegend config={limitConfig} className="mt-3" />
      </Card>
      <Card title="AI credit limit hits" className="col-span-12">
        <DataTable
          aria-label="AI credit limit hits"
          columns={hitColumns}
          rows={sortRows(hitRows, hitColumns, sort)}
          rowId={(h) => h.id}
          sort={sort}
          onSortChange={setSort}
          empty="No one hit their limit in this period"
          className="-mx-3 rounded-none border-0"
        />
      </Card>
    </div>
  );
}

/** A name that opens the row's details: the row's one control, so keys reach it. */
function OpenName({
  name,
  detail,
  onOpen,
  avatar,
}: {
  name: string;
  detail?: ReactNode;
  onOpen: () => void;
  avatar?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "-mx-1 flex max-w-full min-w-0 items-center gap-2 rounded-sm px-1 text-left hover:underline",
        focusRing,
      )}
    >
      {avatar}
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="truncate">{name}</span>
        {detail ? <span className="truncate text-xs text-muted">{detail}</span> : null}
      </span>
    </button>
  );
}

type Opened = { kind: "principal" | "group"; id: string } | null;

/** Credits per agent, scaled by the filters and cut to one agent if one is picked. */
function scaled(credits: Record<AgentKey, number>, k: number, agent: string) {
  const out = { junie: 0, claude: 0, codex: 0, gemini: 0, other: 0 };
  for (const key of agentKeys) {
    out[key] = agent === "all" || agent === key ? Math.round(credits[key] * k) : 0;
  }
  return out;
}
const sum = (credits: Record<AgentKey, number>) => agentKeys.reduce((s, k) => s + credits[k], 0);
const parts = (credits: Record<AgentKey, number>) =>
  agentKeys.map((key) => ({
    key,
    label: agents[key].label,
    value: credits[key],
    color: agents[key].color,
  }));

/** "Credit consumption": who spent what, by agent, per principal or per group. */
function Consumption({
  filters,
  agent,
  opened,
  onOpen,
}: {
  filters: Filters;
  agent: string;
  opened: Opened;
  onOpen: (opened: Opened) => void;
}) {
  const [view, setView] = useState("principals");
  const [sort, setSort] = useState<Sort | null>({ key: "credits", direction: "desc" });
  const [expanded, setExpanded] = useState<string[]>(["backend"]);
  const k = (rangeScale[filters.range] ?? 1) * (toolShare[filters.tool] ?? 1);

  const people = principals
    .filter((p) => filters.principal === "all" || p.id === filters.principal)
    .map((p) => ({ ...p, credits: scaled(p, k, agent) }));
  const peopleMax = Math.max(...people.map((p) => sum(p.credits)), 1);
  const personColumns: Column<(typeof people)[number]>[] = [
    {
      key: "name",
      header: "AI consumer",
      width: "16rem",
      sortValue: (p) => p.name,
      cell: (p) => (
        <OpenName
          name={p.name}
          detail={p.kind === "service" ? "Service account" : p.email}
          avatar={<Avatar name={p.name} size="sm" />}
          onOpen={() => onOpen({ kind: "principal", id: p.id })}
        />
      ),
    },
    {
      key: "credits",
      header: "AI credits used",
      align: "end",
      width: "9rem",
      sortValue: (p) => sum(p.credits),
      cell: (p) => number(sum(p.credits)),
    },
    {
      key: "breakdown",
      header: "Consumption breakdown",
      cell: (p) => (
        <BreakdownBar label={`${p.name}'s AI credits`} max={peopleMax} parts={parts(p.credits)} />
      ),
    },
  ];

  // Groups sort among their siblings; an open group lists its subgroups under it.
  type GroupRow = UsageGroup & { credits: Record<AgentKey, number>; depth: number };
  const groupRow = (g: UsageGroup, depth: number): GroupRow => ({
    ...g,
    depth,
    credits: scaled(groupCredits(g.id), k, agent),
  });
  const top = usageGroups.filter((g) => !g.parent).map((g) => groupRow(g, 0));
  const groupMax = Math.max(...top.map((g) => sum(g.credits)), 1);
  const groupColumns: Column<GroupRow>[] = [
    {
      key: "name",
      header: "Group",
      width: "16rem",
      sortValue: (g) => g.name,
      cell: (g) => {
        const children = usageGroups.some((c) => c.parent === g.id);
        const open = expanded.includes(g.id);
        return (
          <span className="flex min-w-0 items-center gap-1" style={{ paddingLeft: g.depth * 20 }}>
            {children ? (
              <button
                type="button"
                aria-label={`${open ? "Collapse" : "Expand"} ${g.name}`}
                aria-expanded={open}
                onClick={() =>
                  setExpanded((all) => (open ? all.filter((id) => id !== g.id) : [...all, g.id]))
                }
                className={cn(
                  "-ml-1 grid size-5 shrink-0 place-items-center rounded-sm text-muted hover:bg-hover",
                  focusRing,
                )}
              >
                <ChevronRightIcon
                  className={cn(
                    "transition-transform motion-reduce:transition-none",
                    open && "rotate-90",
                  )}
                />
              </button>
            ) : (
              <span aria-hidden="true" className="w-4 shrink-0" />
            )}
            <OpenName
              name={g.name}
              detail={`${groupMembers(g.id).length} members`}
              onOpen={() => onOpen({ kind: "group", id: g.id })}
            />
          </span>
        );
      },
    },
    {
      key: "credits",
      header: "AI credits used",
      align: "end",
      width: "9rem",
      sortValue: (g) => sum(g.credits),
      cell: (g) => number(sum(g.credits)),
    },
    {
      key: "breakdown",
      header: "Consumption breakdown",
      cell: (g) => (
        <BreakdownBar label={`${g.name}'s AI credits`} max={groupMax} parts={parts(g.credits)} />
      ),
    },
  ];
  const groupRows = sortRows(top, groupColumns, sort).flatMap((g) => [
    g,
    ...(expanded.includes(g.id)
      ? sortRows(
          usageGroups.filter((c) => c.parent === g.id).map((c) => groupRow(c, 1)),
          groupColumns,
          sort,
        )
      : []),
  ]);

  return (
    <Tabs value={view} onValueChange={(v) => setView(String(v))}>
      <Card
        title="AI credit consumption report"
        actions={
          <TabsList variant="pill" aria-label="Group by">
            <TabsTab value="principals">Principals</TabsTab>
            <TabsTab value="groups">Groups</TabsTab>
          </TabsList>
        }
      >
        <SeriesLegend config={pick(agentKeys)} className="mb-3" />
        <TabsPanel value="principals">
          <DataTable
            aria-label="AI credit consumption by principal"
            columns={personColumns}
            rows={sortRows(people, personColumns, sort)}
            rowId={(p) => p.id}
            sort={sort}
            onSortChange={setSort}
            current={opened?.kind === "principal" ? opened.id : null}
            className="-mx-3 rounded-none border-0"
          />
        </TabsPanel>
        <TabsPanel value="groups">
          <DataTable
            aria-label="AI credit consumption by group"
            columns={groupColumns}
            rows={groupRows}
            rowId={(g) => g.id}
            sort={sort}
            onSortChange={setSort}
            current={opened?.kind === "group" ? opened.id : null}
            className="-mx-3 rounded-none border-0"
          />
        </TabsPanel>
      </Card>
    </Tabs>
  );
}

/** Per agent, high to low: a key, the agent, its credits and share. */
function BreakdownList({ credits }: { credits: Record<AgentKey, number> }) {
  const total = sum(credits) || 1;
  const rows = agentKeys
    .filter((key) => credits[key] > 0)
    .toSorted((a, b) => credits[b] - credits[a]);
  return (
    <div className="grid gap-3">
      <BreakdownBar label="AI credits by agent" parts={parts(credits)} />
      <ul className="grid text-sm">
        {rows.map((key) => (
          <li key={key} className="flex h-row items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-[2px]"
              style={{ background: agents[key].color }}
            />
            <span className="mr-auto truncate">{agents[key].label}</span>
            <span className="tabular-nums">{number(credits[key])}</span>
            <span className="w-10 text-right text-muted tabular-nums">
              {Math.round((credits[key] / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A section heading in the details panel. */
function DetailHeading({ children }: { children: ReactNode }) {
  return <h3 className="mt-5 mb-2 text-xs font-medium text-muted">{children}</h3>;
}

/** The right panel: one principal's or one group's consumption for the period. */
function Details({
  opened,
  filters,
  agent,
  onClose,
}: {
  opened: NonNullable<Opened>;
  filters: Filters;
  agent: string;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const k = (rangeScale[filters.range] ?? 1) * (toolShare[filters.tool] ?? 1);
  const principal = principals.find((p) => p.id === opened.id);
  const group = usageGroups.find((g) => g.id === opened.id);
  const credits =
    opened.kind === "principal" && principal
      ? scaled(principal, k, agent)
      : scaled(groupCredits(opened.id), k, agent);
  const name = (opened.kind === "principal" ? principal?.name : group?.name) ?? "";
  const members = groupMembers(opened.id)
    .filter((m) => m.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map((m) => ({ ...m, total: sum(scaled(m, k, agent)) }))
    .toSorted((a, b) => b.total - a.total);

  return (
    <section
      aria-label="Consumption details"
      className="flex w-[400px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <PanelHeader
        title={opened.kind === "principal" ? "AI consumer" : "Group"}
        actions={
          <Tooltip content="Close">
            <ToolbarButton aria-label="Close details" onClick={onClose}>
              <CloseIcon />
            </ToolbarButton>
          </Tooltip>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-pad pb-pad">
        <div className="flex items-center gap-3">
          {opened.kind === "principal" ? <Avatar name={name} size="lg" /> : null}
          <div className="grid min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold">{name}</h2>
            <p className="truncate text-sm text-muted">
              {opened.kind === "principal"
                ? principal?.kind === "service"
                  ? "Service account"
                  : principal?.email
                : `${groupMembers(opened.id).length} members`}
            </p>
          </div>
          {opened.kind === "principal" && principal?.kind === "user" ? (
            <a href={`mailto:${principal.email}`} className={cn(buttonClass({}), "gap-2")}>
              <MailIcon />
              Contact
            </a>
          ) : null}
        </div>
        <dl className="mt-4 grid grid-cols-[112px_minmax(0,1fr)] text-sm">
          <Property label="Time period" icon={<CalendarIcon />}>
            <span className="truncate">{rangePeriod[filters.range]}</span>
          </Property>
          <Property label="AI credits" icon={<BarChartIcon />}>
            <span className="tabular-nums">{number(sum(credits))}</span>
          </Property>
          {opened.kind === "principal" ? (
            <Property label="Limit hit" icon={<WarningIcon />}>
              {principal?.limitHit ? (
                <span>{principal.limitHit}</span>
              ) : (
                <span className="text-muted">No</span>
              )}
            </Property>
          ) : null}
        </dl>
        <DetailHeading>Consumption breakdown</DetailHeading>
        <BreakdownList credits={credits} />
        {opened.kind === "principal" && principal ? (
          <>
            <DetailHeading>Sessions with most AI credits used</DetailHeading>
            <ul aria-label="Sessions with most AI credits used" className="grid text-sm">
              {topSessions({ ...principal, ...credits }).map((s) => (
                <li
                  key={s.id}
                  className="flex h-[calc(var(--spacing-row)+12px)] items-center gap-3 border-b border-separator last:border-b-0"
                >
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate">{s.task}</span>
                    <span className="text-xs text-muted tabular-nums">{s.start}</span>
                  </span>
                  <span className="tabular-nums">{number(s.credits)}</span>
                </li>
              ))}
            </ul>
            <Button variant="ghost" className="mt-2 -ml-2.5 px-2.5 text-link">
              See more sessions
            </Button>
          </>
        ) : (
          <>
            <DetailHeading>Users</DetailHeading>
            <Input
              aria-label="Search users"
              placeholder="Search"
              start={<SearchIcon />}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
            />
            <ul aria-label="Users" className="mt-2 grid text-sm">
              {members.map((m) => (
                <li key={m.id} className="flex h-row items-center gap-2">
                  <Avatar name={m.name} size="sm" />
                  <span className="mr-auto truncate">{m.name}</span>
                  <span className="tabular-nums">{number(m.total)}</span>
                </li>
              ))}
              {members.length === 0 ? (
                <li className="py-3 text-center text-muted">No users match</li>
              ) : null}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

/** Filters in the header sit like its other controls: no border until hover. */
const filterSelect = "min-w-0 border-transparent bg-transparent pl-2.5 hover:bg-hover";

const principalOptions = [
  { value: "all", label: "All principals" },
  ...principals.map((p) => ({ value: p.id, label: p.name })),
];

function UsagePage() {
  const [report, setReport] = useState("adoption");
  const [filters, setFilters] = useState<Filters>({ range: "30", tool: "all", principal: "all" });
  const [agent, setAgent] = useState("all");
  const [opened, setOpened] = useState<Opened>(null);
  const set = (key: keyof Filters) => (value: string | null) =>
    setFilters((f) => ({ ...f, [key]: value ?? f[key] }));
  const details = report === "consumption" && opened;
  return (
    <ScreenPage title="Usage screen" testId="usage-screen">
      <AirRail active="usage" />
      <Tabs
        value={report}
        onValueChange={(v) => setReport(String(v))}
        render={<main aria-label="Usage" />}
        className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
      >
        <header className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-2">
          <h2 className="flex h-control shrink-0 items-center gap-2 px-2.5 text-sm font-medium">
            <BarChartIcon className="text-muted" />
            Usage
          </h2>
          <HeaderDivider />
          <TabsList variant="pill" aria-label="Report" className="shrink-0">
            <TabsTab value="adoption">AI adoption and usage</TabsTab>
            <TabsTab value="consumption">Credit consumption</TabsTab>
          </TabsList>
          <fieldset className="ml-auto flex min-w-0 items-center gap-2">
            <legend className="sr-only">Filters, times in UTC</legend>
            <Select
              aria-label="Time range"
              className={filterSelect}
              value={filters.range}
              onValueChange={set("range")}
              options={usageRanges}
            />
            <Select
              aria-label="Tool"
              className={filterSelect}
              value={filters.tool}
              onValueChange={set("tool")}
              options={usageTools}
            />
            <Select
              aria-label="Principal"
              className={filterSelect}
              value={filters.principal}
              onValueChange={set("principal")}
              options={principalOptions}
            />
            {report === "consumption" ? (
              <Select
                aria-label="Agent"
                className={filterSelect}
                value={agent}
                onValueChange={(v) => setAgent(v ?? "all")}
                options={agentOptions}
              />
            ) : null}
          </fieldset>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <TabsPanel value="adoption">
            <Adoption filters={filters} />
          </TabsPanel>
          <TabsPanel value="consumption">
            <Consumption filters={filters} agent={agent} opened={opened} onOpen={setOpened} />
          </TabsPanel>
        </div>
      </Tabs>
      {details ? (
        <Details
          key={`${details.kind}-${details.id}`}
          opened={details}
          filters={filters}
          agent={agent}
          onClose={() => setOpened(null)}
        />
      ) : null}
      <SideToolbar
        panel={{
          label: "Details",
          shown: !!details,
          onShownChange: (shown) =>
            setOpened(shown ? { kind: "principal", id: principals[0]?.id ?? "" } : null),
        }}
      />
    </ScreenPage>
  );
}
