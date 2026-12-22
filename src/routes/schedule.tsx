import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage, type ScreenPath } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { agents } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import {
  type AskState,
  AskCard,
  HeaderDivider,
  newAsk,
  type PanelWidth,
  Property,
  TaskBar,
} from "@/catalog/work";
import {
  formatDuration,
  NOW,
  OwnerMark,
  ownerName,
  pullRequests,
  rounding,
  type Step,
  otherSteps,
  steps as roundingSteps,
  t,
} from "@/catalog/schedule";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import { formatClock, Gantt } from "@/ui/gantt";
import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "@/ui/menu";
import {
  BoardIcon,
  ChecklistIcon,
  ClockIcon,
  FileIcon,
  FilterIcon,
  GanttIcon,
  ListIcon,
  PullRequestIcon,
  SlidersIcon,
} from "@/ui/icons";
import { PermissionRequest } from "@/ui/permission";
import { PromptInput } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { type StepStatus, Timeline, TimelineItem } from "@/ui/timeline";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/schedule")({ component: SchedulePage });

/** View switch: an icon and the view's name, like the scope switch on My Work. */
function ViewLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <>
      <span className="flex @max-[560px]/steps:hidden [&_svg]:size-3.5">{icon}</span>
      {label}
    </>
  );
}

/** A step's start and end, like "2:30 PM – 4:20 PM". */
function clockRange(step: Step) {
  return step.end
    ? `${formatClock(step.start)} – ${formatClock(step.end)}`
    : formatClock(step.start);
}

type ViewProps = { steps: Step[]; selected: string; onSelect: (id: string) => void };

/** The steps as rows, earliest first: status, title, owner and time. */
function StepList({ steps, selected, onSelect }: ViewProps) {
  return (
    <ul
      aria-label="Steps today"
      className="grid grid-cols-[auto_minmax(8rem,1fr)_auto_auto] gap-x-6 px-inset pb-2 text-sm"
    >
      {steps
        .toSorted((a, b) => a.start - b.start)
        .map((step) => (
          <li key={step.id} className="col-span-full grid grid-cols-subgrid">
            <button
              type="button"
              aria-current={step.id === selected || undefined}
              onClick={() => onSelect(step.id)}
              className={cn(
                "col-span-full grid h-[calc(var(--ui-control)+4px)] grid-cols-subgrid items-center rounded-md px-2.5 text-left hover:bg-hover aria-current:bg-selection-inactive",
                focusRing,
                "focus-visible:-outline-offset-2",
              )}
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <StatusIcon status={step.status} />
                <span className="@max-[640px]/steps:sr-only">{statusLabels[step.status]}</span>
              </span>
              <span title={step.title} className="truncate">
                {step.title}
              </span>
              <span className="flex items-center gap-2 whitespace-nowrap">
                <OwnerMark owner={step.owner} />
                {ownerName(step.owner)}
              </span>
              <span className="text-right whitespace-nowrap text-muted tabular-nums">
                {formatClock(step.start)}
                {step.end ? (
                  <span className="@max-[640px]/steps:hidden"> – {formatClock(step.end)}</span>
                ) : null}
              </span>
            </button>
          </li>
        ))}
    </ul>
  );
}

/** The columns of the board, in the Inbox's order. */
const boardOrder: WorkStatus[] = [
  "needs",
  "review",
  "progress",
  "queued",
  "todo",
  "stopped",
  "done",
];

/** The steps as cards, one column per status that has some. */
function StepBoard({ steps, selected, onSelect }: ViewProps) {
  const columns = boardOrder
    .map((status) => ({ status, steps: steps.filter((s) => s.status === status) }))
    .filter((column) => column.steps.length);
  return (
    <div className="grid min-w-max auto-cols-[minmax(232px,1fr)] grid-flow-col gap-3 px-pad pb-pad">
      {columns.map((column) => (
        <section key={column.status} aria-label={statusLabels[column.status]}>
          <h2 className="flex h-control items-center gap-2 text-sm font-medium">
            <StatusIcon status={column.status} />
            {statusLabels[column.status]}
            <span className="font-normal text-muted">{column.steps.length}</span>
          </h2>
          <ul className="mt-1 grid gap-2">
            {column.steps.map((step) => (
              <li key={step.id}>
                <button
                  type="button"
                  aria-current={step.id === selected || undefined}
                  onClick={() => onSelect(step.id)}
                  className={cn(
                    "grid w-full gap-1 rounded-lg border border-separator bg-card p-3 text-left text-sm",
                    "hover:bg-[linear-gradient(var(--color-hover),var(--color-hover))]",
                    "aria-current:border-focus",
                    focusRing,
                  )}
                >
                  <span className="font-medium text-pretty">{step.title}</span>
                  {step.task === step.title ? null : (
                    <span title={step.task} className="truncate text-xs text-muted">
                      {step.task}
                    </span>
                  )}
                  <span className="mt-1 flex items-center gap-2 text-xs">
                    <OwnerMark owner={step.owner} />
                    {ownerName(step.owner)}
                    <span className="ml-auto text-muted tabular-nums">{clockRange(step)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function StepsPanel({
  steps,
  selected,
  onSelect,
  onMove,
}: {
  steps: Step[];
  selected: string;
  onSelect: (id: string) => void;
  onMove: (id: string, start: number, end: number | undefined) => void;
}) {
  const [view, setView] = useState("timeline");
  const [dependencies, setDependencies] = useState(false);
  return (
    <section
      aria-label="Steps"
      className="@container/steps flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-inset pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 border-0 px-2.5">
          <ChecklistIcon className="text-muted" />
          Steps <span className="text-muted">{steps.length}</span>
        </Button>
        <HeaderDivider />
        <SegmentedControl
          aria-label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: "list", label: <ViewLabel icon={<ListIcon />} label="List" /> },
            { value: "board", label: <ViewLabel icon={<BoardIcon />} label="Board" /> },
            { value: "timeline", label: <ViewLabel icon={<GanttIcon />} label="Timeline" /> },
          ]}
        />
        <span className="ml-auto text-sm whitespace-nowrap text-muted">
          <time dateTime="2026-12-03" className="@max-[640px]/steps:hidden">
            Thu, Dec 3
          </time>
        </span>
        <Toolbar aria-label="Display" className="ml-1">
          <Tooltip content="Filter">
            <ToolbarButton aria-label="Filter">
              <FilterIcon />
            </ToolbarButton>
          </Tooltip>
          {view === "timeline" ? (
            <Menu>
              <Tooltip content="Display options">
                <MenuTrigger render={<ToolbarButton aria-label="Display options" />}>
                  <SlidersIcon />
                </MenuTrigger>
              </Tooltip>
              <MenuContent align="end">
                <MenuCheckboxItem
                  value="dependencies"
                  checked={dependencies}
                  onCheckedChange={setDependencies}
                  closeOnSelect={false}
                >
                  Show dependencies
                </MenuCheckboxItem>
              </MenuContent>
            </Menu>
          ) : null}
        </Toolbar>
        <Button render={<ScreenLink to="/new-task" />}>New task</Button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        {view === "list" ? (
          <StepList steps={steps} selected={selected} onSelect={onSelect} />
        ) : null}
        {view === "board" ? (
          <StepBoard steps={steps} selected={selected} onSelect={onSelect} />
        ) : null}
        {view === "timeline" ? (
          <Gantt
            className="h-full"
            aria-label="Steps today"
            hourWidth={240}
            from={t(11, 50)}
            to={t(18, 0)}
            now={NOW}
            selected={selected}
            onSelect={onSelect}
            dependencies={dependencies}
            onMove={onMove}
            steps={steps.map((step) => ({ ...step, owner: <OwnerMark owner={step.owner} /> }))}
          />
        ) : null}
      </div>
    </section>
  );
}

/** The screen that shows a task, where the kit has one. */
const taskScreens: Record<string, ScreenPath> = {
  [rounding]: "/chat",
  "Email buyers when an order is delayed": "/review",
};

type Action = { title: string; time?: string; status?: StepStatus };

/** What happened in a step so far. Waiting for you gets a plain dot, not a spinner. */
function activityOf(step: Step): Action[] {
  if (step.id === "rule") {
    const answered = step.status !== "needs";
    return [
      {
        title: "Read Discount.kt and the checkout flow",
        time: "2:31 PM",
        status: "complete",
      },
      { title: "Found two rules that give different totals", time: "2:38 PM", status: "complete" },
      {
        title: "Asked you where to round",
        time: "2:44 PM",
        status: answered ? "complete" : undefined,
      },
      {
        title: "Apply the rule and rerun DiscountTest",
        status: answered ? "current" : "upcoming",
      },
    ];
  }
  const time = formatClock(step.start);
  if (step.start > NOW) return [{ title: `Starts: ${step.title}`, time, status: "upcoming" }];
  const started: Action = { title: `Started: ${step.title}`, time, status: "complete" };
  return step.status === "stopped" ? [started, { title: "You denied the command" }] : [started];
}

function StepPanel({
  step,
  ask,
  onAskChange,
  onAnswer,
  onClose,
  width,
}: {
  step: Step;
  ask: AskState;
  onAskChange: (ask: AskState) => void;
  /** You answered the step's question, or allowed or denied its command. */
  onAnswer: (denied?: boolean) => void;
  onClose: () => void;
  width: PanelWidth;
}) {
  // The card stays as the record after you answer. A decided command's is the request's own,
  // so it goes when the panel closes or another step opens.
  const [waiting] = useState(step.status === "needs");
  const asked = waiting || ask.sent ? step.ask : undefined;
  const pullRequest = pullRequests[step.task];
  return (
    <section
      aria-label="Step details"
      className={cn(
        "flex w-[460px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel",
        width.expanded && "w-auto min-w-0 flex-1",
      )}
    >
      <div className="min-h-0 flex-1 overflow-auto px-pad pt-3 pb-pad">
        <TaskBar
          path={`shop-api / ${step.task}`}
          open={taskScreens[step.task]}
          onClose={onClose}
          width={width}
          className="-mx-2"
        />
        <h2 className="mt-2 text-lg font-semibold text-balance">{step.title}</h2>
        <dl className="mt-3 grid grid-cols-[128px_minmax(0,1fr)] text-sm">
          <Property label="Status" icon={<StatusIcon status={step.status} />}>
            {statusLabels[step.status as WorkStatus]}
          </Property>
          <Property label="Owner" icon={<OwnerMark owner={step.owner} />}>
            {ownerName(step.owner)}
          </Property>
          <Property label="Time" icon={<ClockIcon />}>
            <span className="tabular-nums">{clockRange(step)}</span>
            {step.end ? (
              <span className="text-muted tabular-nums">
                · {formatDuration(step.end - step.start)}
              </span>
            ) : null}
          </Property>
          <Property label="Linked" icon={<PullRequestIcon />}>
            {pullRequest ? (
              <Badge className="[&_b]:text-fg">
                shop-api <b className="font-medium">{pullRequest}</b>
              </Badge>
            ) : (
              <span className="text-muted">No pull request yet</span>
            )}
          </Property>
        </dl>
        {asked ? (
          <div className="mt-4">
            {"request" in asked ? (
              <PermissionRequest
                agent={asked.agent}
                agentIcon={agents[asked.agent].icon}
                {...asked.request}
                onDecision={(decision) => onAnswer(decision === "deny")}
              />
            ) : (
              <AskCard
                {...asked}
                state={ask}
                onStateChange={onAskChange}
                onSubmit={() => onAnswer()}
              />
            )}
          </div>
        ) : null}
        <h3 className="mt-5 mb-2 text-xs font-medium text-muted">Activity</h3>
        <Timeline aria-label="Step activity">
          {activityOf(step).map((item) => (
            <TimelineItem key={item.title} {...item} />
          ))}
        </Timeline>
      </div>
      <div className="px-pad pb-pad">
        <PromptInput
          aria-label="Comment"
          placeholder="Leave a comment…"
          triggers={[
            {
              char: "@",
              items: [{ value: "discount", label: "Discount.kt", icon: <FileIcon /> }],
            },
          ]}
          onSubmit={() => {}}
        />
      </div>
    </section>
  );
}

function SchedulePage() {
  const [selected, setSelected] = useState("rule");
  const [details, setDetails] = useState(false);
  const [expanded, setExpanded] = useState(false);
  // A panel that closes comes back at its own width.
  const showDetails = (shown: boolean) => {
    setDetails(shown);
    if (!shown) setExpanded(false);
  };
  const [steps, setSteps] = useState([...roundingSteps, ...otherSteps]);
  // The answers live here, so they outlast the panel and a look at another step.
  const [asks, setAsks] = useState<Record<string, AskState>>({});
  const step = steps.find((s) => s.id === selected) ?? (steps[0] as Step);
  return (
    <ScreenPage title="Task timeline screen" testId="schedule-screen">
      <AirRail active="tasks" />
      {/* Kept mounted while the step fills the window, so the steps keep their view. */}
      <div className={details && expanded ? "hidden" : "contents"}>
        <StepsPanel
          steps={steps}
          selected={selected}
          onMove={(id, start, end) =>
            setSteps((all) => all.map((s) => (s.id === id ? { ...s, start, end } : s)))
          }
          onSelect={(id) => {
            setSelected(id);
            showDetails(true);
          }}
        />
      </div>
      {details ? (
        <StepPanel
          key={step.id}
          step={step}
          ask={asks[step.id] ?? newAsk}
          onAskChange={(ask) => setAsks((all) => ({ ...all, [step.id]: ask }))}
          onAnswer={(denied) => {
            const status = denied ? "stopped" : step.start > NOW ? "queued" : "progress";
            setSteps((all) => all.map((s) => (s.id === step.id ? { ...s, status } : s)));
          }}
          onClose={() => showDetails(false)}
          width={{ expanded, onExpandedChange: setExpanded }}
        />
      ) : null}
      <SideToolbar panel={{ label: "Step details", shown: details, onShownChange: showDetails }} />
    </ScreenPage>
  );
}
