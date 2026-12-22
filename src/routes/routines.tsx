import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import {
  type Routine,
  type RoutineState,
  type RoutineStep,
  type Run,
  type Runner,
  routines,
  runnerGroups,
  runOutcome,
  stepIcons,
  triageRuns,
} from "@/catalog/routines";
import { Avatar } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button, buttonClass } from "@/ui/button";
import { Chip, ChipButton } from "@/ui/chip";
import { ChipPicker } from "@/ui/chip-picker";
import { DayColumns } from "@/ui/chart";
import { cn, focusRing } from "@/ui/cn";
import {
  ClockIcon,
  DocumentIcon,
  FolderIcon,
  IssueIcon,
  MoreIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
} from "@/ui/icons";
import { Select } from "@/ui/select";
import { StatusIcon } from "@/ui/status-icon";
import { AddStep, Step, StepFlow, StepOutcome, StepToken } from "@/ui/step-flow";
import { Switch } from "@/ui/switch";
import { Tabs, TabsList, TabsTab } from "@/ui/tabs";
import { Tooltip } from "@/ui/tooltip";
import { DisplayText } from "@/ui/display-text";

export const Route = createFileRoute("/routines")({ component: RoutinesPage });

const stateBadge: Record<RoutineState, ReactNode> = {
  on: null,
  paused: <Badge>Paused</Badge>,
  draft: <Badge>Draft</Badge>,
};

/** The routines on the left: name, what starts it, and a badge when it isn't on. */
function RoutineList({
  value,
  onValueChange,
}: {
  value: string;
  onValueChange: (id: string) => void;
}) {
  return (
    <section
      aria-label="Routines"
      className="flex w-60 shrink-0 flex-col border-r border-separator xl:w-72"
    >
      <header className="flex h-12 shrink-0 items-center gap-2 pr-2 pl-pad">
        <h2 className="text-sm font-semibold">Routines</h2>
        <span className="text-sm text-muted">{routines.length}</span>
        <Tooltip content="Search routines">
          <Button variant="ghost" icon aria-label="Search routines" className="ml-auto">
            <SearchIcon />
          </Button>
        </Tooltip>
        <Tooltip content="New routine">
          <ScreenLink
            to="/routine-draft"
            aria-label="New routine"
            className={buttonClass({ variant: "ghost", icon: true })}
          >
            <PlusIcon />
          </ScreenLink>
        </Tooltip>
      </header>
      {/* Like the other lists: the open routine is grey, and blue while the list has focus. */}
      <ul className="group/routines grid content-start gap-0.5 overflow-y-auto px-inset pb-2">
        {routines.map((routine) => (
          <li key={routine.id}>
            <button
              type="button"
              aria-current={routine.id === value ? "true" : undefined}
              onClick={() => onValueChange(routine.id)}
              className={cn(
                "grid w-full gap-0.5 rounded-md px-2.5 py-2 text-left hover:bg-hover",
                "aria-[current=true]:bg-selection-inactive group-focus-within/routines:aria-[current=true]:bg-selection",
                focusRing,
              )}
            >
              <span className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate" title={routine.name}>
                  {routine.name}
                </span>
                {stateBadge[routine.state]}
              </span>
              <span className="truncate text-xs text-muted">
                {routine.starts}
                {routine.totalRuns ? ` · ${routine.totalRuns} runs` : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One step of the flow, drawn by its kind. */
function FlowStep({
  step,
  selected,
  onSelect,
  runners,
  onRunner,
}: {
  step: RoutineStep;
  selected: boolean;
  onSelect: () => void;
  runners: Record<string, Runner>;
  onRunner: (key: string, runner: Runner) => void;
}) {
  const picker = (key: string, fallback: Runner, label: string) => (
    <ChipPicker
      aria-label={label}
      groups={runnerGroups}
      value={runners[key] ?? fallback}
      onValueChange={(value) => onRunner(key, value as Runner)}
      searchLabel="Search members"
      searchPlaceholder="Search members…"
    />
  );
  const common = { icon: stepIcons[step.kind], selected, onSelect };
  switch (step.kind) {
    case "trigger":
      return (
        <Step
          {...common}
          label={`An issue in ${step.app} ${step.event}`}
          title={
            <>
              An issue in <StepToken>{step.app}</StepToken>
              <StepToken>{step.event}</StepToken>
            </>
          }
        />
      );
    case "schedule":
      return <Step {...common} title={step.when} />;
    case "read":
      return (
        <Step
          {...common}
          title={step.title}
          end={<ChipButton icon={<DocumentIcon />}>{step.doc}</ChipButton>}
        />
      );
    case "act":
      return (
        <Step
          {...common}
          title={step.title}
          end={picker(step.id, step.runner, `Who does ${step.title}`)}
        />
      );
    case "choose":
      return (
        <Step
          {...common}
          title={step.title}
          end={picker(step.id, step.runner, `Who does ${step.title}`)}
        >
          {step.outcomes.map((o) => (
            <StepOutcome
              key={o.outcome}
              outcome={o.outcome}
              action={o.action}
              end={picker(
                `${step.id}:${o.outcome}`,
                o.runner,
                `Who does ${o.action} after ${o.outcome}`,
              )}
            />
          ))}
        </Step>
      );
    case "notify":
      return (
        <Step
          {...common}
          title="Notify a person"
          end={picker(step.id, step.person, "Who to notify")}
        />
      );
    case "post":
      return <Step {...common} title="Post the result" end={<Chip>{step.channel}</Chip>} />;
  }
}

/** The routine: name, owner, then its steps. */
function RoutineFlow({ routine }: { routine: Routine }) {
  const [selected, setSelected] = useState<string | null>(routine.steps[1]?.id ?? null);
  const [runners, setRunners] = useState<Record<string, Runner>>({});
  const [on, setOn] = useState(routine.state === "on");
  return (
    // The runs beside it give up room first, down to their own least width.
    <div className="min-w-[416px] flex-1 overflow-y-auto px-pad pb-8 xl:min-w-[480px] min-[1400px]:px-8">
      <header>
        <div className="flex h-12 items-center gap-3">
          <h2 className="text-lg font-semibold">
            <DisplayText>{routine.name}</DisplayText>
          </h2>
          <Button variant="ghost" icon aria-label="Routine actions" className="-mr-1.5 ml-auto">
            <MoreIcon />
          </Button>
        </div>
        <p className="text-sm text-muted">{routine.description}</p>
      </header>
      <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <div className="flex items-center gap-2">
          <dt className="sr-only">State</dt>
          <dd className="flex items-center gap-2">
            <Switch
              aria-label="Routine on"
              checked={on}
              onCheckedChange={setOn}
              disabled={routine.state === "draft"}
            />
            <span className={on ? "text-fg" : "text-muted"}>
              {routine.state === "draft" ? "Draft" : on ? "On" : "Paused"}
            </span>
          </dd>
        </div>
        <div className="flex items-center gap-1.5 text-muted">
          <dt className="sr-only">Owner</dt>
          <dd className="flex items-center gap-1.5">
            <Avatar name={routine.owner} size="sm" />
            {routine.owner}
          </dd>
        </div>
        <div className="flex items-center gap-1.5 text-muted">
          <dt className="sr-only">Project</dt>
          <dd className="flex items-center gap-1.5">
            <FolderIcon />
            Project <span className="text-fg">shop-api</span>
          </dd>
        </div>
        <div className="flex items-center gap-1.5 text-muted">
          <dt className="sr-only">Last edit</dt>
          <dd className="flex items-center gap-1.5">
            <ClockIcon />
            {routine.edited}
          </dd>
        </div>
      </dl>
      <h3 className="mt-7 mb-2 text-sm font-medium">Actions</h3>
      <StepFlow aria-label="Actions">
        {routine.steps.map((step) => (
          <FlowStep
            key={step.id}
            step={step}
            selected={selected === step.id}
            onSelect={() => setSelected(selected === step.id ? null : step.id)}
            runners={runners}
            onRunner={(key, runner) => setRunners((all) => ({ ...all, [key]: runner }))}
          />
        ))}
        <AddStep />
      </StepFlow>
      <Widget
        title="Request"
        action={
          <Tooltip content="Edit the request">
            <button type="button" aria-label="Edit the request" className={widgetButton}>
              <PencilIcon />
            </button>
          </Tooltip>
        }
        className="mt-7"
      >
        <p className="text-sm text-pretty">
          When a new issue opens in shop-api, read the triage runbook and sort it. Clear fixes go to
          Junie as a draft PR, deeper problems to Codex to reproduce, and the rest get an answer.
          Tell Mira what you found.
        </p>
      </Widget>
      <Widget title="Runs this week" className="mt-4">
        <DayColumns aria-label="Runs per day this week" days={runsWeek} height={72} />
      </Widget>
    </div>
  );
}

const widgetButton = cn(
  "grid size-control shrink-0 place-items-center rounded-full bg-hover text-fg hover:bg-pressed",
  focusRing,
);

/** A block in the overview widgets' style: an outline on the panel, the title and its buttons on top. */
function Widget({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn("rounded-lg border border-separator p-pad-lg", className)}
    >
      <header className="-mt-1 mb-4 flex shrink-0 items-center gap-1">
        <h3 className="mr-2 text-sm font-medium">{title}</h3>
        {action ? (
          <span className="-my-1 -mr-1.5 ml-auto flex items-center gap-1">{action}</span>
        ) : null}
      </header>
      {children}
    </section>
  );
}

const runsWeek = [
  { label: "Fri", value: 21 },
  { label: "Sat", value: 4 },
  { label: "Sun", value: 3 },
  { label: "Mon", value: 26 },
  { label: "Tue", value: 19 },
  { label: "Wed", value: 23 },
  { label: "Thu", value: 14, current: true },
];

/** A number on a quiet tile: total runs, average time. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <section
      aria-label={label}
      className="grid gap-3 rounded-lg border border-separator bg-card p-pad"
    >
      <h3 className="text-xs text-muted">{label}</h3>
      <p className="text-lg tracking-tight tabular-nums">{value}</p>
    </section>
  );
}

type RunFilter = "all" | "attention" | "stopped";

/** Who it runs as, how often and for how much, then the runs. */
function RoutineRuns({ routine }: { routine: Routine }) {
  const [runsAs, setRunsAs] = useState<Runner>(routine.runsAs);
  const [filter, setFilter] = useState<RunFilter>("all");
  const runs = routine.id === "triage" ? triageRuns : [];
  const shown = runs.filter((run) =>
    filter === "attention"
      ? run.outcome === "waiting"
      : filter === "stopped"
        ? run.outcome === "stopped"
        : true,
  );
  const attention = runs.filter((run) => run.outcome === "waiting").length;
  return (
    <aside
      aria-label="Runs"
      className="@container flex w-[480px] min-w-[324px] flex-col gap-3 overflow-y-auto border-l border-separator px-pad pb-pad"
    >
      <div className="-mb-3 flex h-12 shrink-0 items-center gap-2 text-sm">
        <span className="text-muted">Runs as</span>
        <ChipPicker
          aria-label="Runs as"
          groups={runnerGroups.slice(0, 1)}
          value={runsAs}
          onValueChange={(value) => setRunsAs(value as Runner)}
          searchLabel="Search agents"
          searchPlaceholder="Search agents…"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Figure label="Total runs" value={String(routine.totalRuns)} />
        <Figure label="Average time" value={routine.averageTime} />
      </div>
      <div className="flex h-11 shrink-0 items-center gap-2 rounded-lg border border-separator bg-card pr-1.5 pl-pad text-sm">
        <span className="text-muted">Credits</span>
        <Select
          aria-label="Credits"
          defaultValue="run"
          className="ml-auto min-w-0 border-transparent bg-transparent hover:bg-pressed"
          options={[
            { value: "run", label: `${routine.credits} credits per run` },
            { value: "week", label: `${routine.credits * 31} credits this week` },
            { value: "month", label: `${routine.credits * 130} credits this month` },
          ]}
        />
      </div>
      <Tabs
        value={filter}
        onValueChange={(value) => setFilter(value as RunFilter)}
        className="mt-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <TabsList variant="pill" aria-label="Show runs">
            <TabsTab value="all">All</TabsTab>
            <TabsTab value="attention" className="gap-1.5">
              Needs attention
              {attention ? <Badge>{attention}</Badge> : null}
            </TabsTab>
            <TabsTab value="stopped">Stopped</TabsTab>
          </TabsList>
          <Select
            aria-label="Period"
            defaultValue="all"
            className="ml-auto min-w-0"
            options={[
              { value: "all", label: "All time" },
              { value: "week", label: "This week" },
              { value: "today", label: "Today" },
            ]}
          />
        </div>
      </Tabs>
      <RunTable runs={shown} />
    </aside>
  );
}

function RunTable({ runs }: { runs: Run[] }) {
  return (
    <table aria-label="Latest runs" className="w-full table-fixed border-collapse text-sm">
      <colgroup>
        <col />
        <col className="w-30 @max-[400px]:hidden" />
      </colgroup>
      <thead>
        <tr className="border-b border-separator text-left text-xs text-muted">
          <th scope="col" className="h-row pl-8 font-medium">
            Run
          </th>
          {/* In a narrow panel the outcome shows by its icon, which names it too. */}
          <th scope="col" className="h-row font-medium @max-[400px]:hidden">
            Outcome
          </th>
        </tr>
      </thead>
      <tbody>
        {runs.length === 0 ? (
          <tr>
            <td colSpan={2} className="py-8 text-center text-muted">
              No runs here
            </td>
          </tr>
        ) : (
          runs.map((run) => {
            const outcome = runOutcome[run.outcome];
            return (
              <tr key={run.id} className="border-b border-separator hover:bg-hover">
                <td className="h-[calc(var(--spacing-row)+12px)] pr-2">
                  <span className="flex min-w-0 items-center gap-2.5 pl-1.5">
                    <span className="shrink-0" title={outcome.label}>
                      <StatusIcon status={outcome.status} label={outcome.label} />
                    </span>
                    {run.outcome === "waiting" ? (
                      <ScreenLink
                        to="/schedule"
                        title={run.title}
                        className={cn("-my-1 truncate rounded-sm py-1 hover:underline", focusRing)}
                      >
                        {run.title}
                      </ScreenLink>
                    ) : (
                      <span className="truncate" title={run.title}>
                        {run.title}
                      </span>
                    )}
                    <Chip icon={<IssueIcon />} className="text-muted">
                      {run.source}
                    </Chip>
                  </span>
                </td>
                <td
                  className={cn(
                    "truncate @max-[400px]:hidden",
                    run.outcome === "waiting" ? "text-fg" : "text-muted",
                  )}
                >
                  {outcome.label}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

function RoutinesPage() {
  const [current, setCurrent] = useState("triage");
  const routine = routines.find((r) => r.id === current) ?? (routines[0] as Routine);
  return (
    <ScreenPage title="Routine screen" testId="routine-screen" height={860}>
      <AirRail active="routines" />
      <section
        aria-label="Routine"
        className="flex min-w-0 flex-1 overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
      >
        <RoutineList value={current} onValueChange={setCurrent} />
        <div key={routine.id} className="flex min-w-0 flex-1">
          <RoutineFlow routine={routine} />
          <RoutineRuns routine={routine} />
        </div>
      </section>
      <SideToolbar panel={{ label: "Details", shown: false, onShownChange: () => {} }} />
    </ScreenPage>
  );
}
