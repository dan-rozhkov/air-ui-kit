import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { AskCard, HeaderDivider, type PanelWidth, Property, TaskBar } from "@/catalog/work";
import {
  NOW,
  OwnerMark,
  ownerName,
  rounding,
  type Step,
  otherSteps,
  steps as roundingSteps,
  t,
} from "@/catalog/schedule";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn } from "@/ui/cn";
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
import { PromptInput } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { Timeline, TimelineItem } from "@/ui/timeline";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/schedule")({ component: SchedulePage });

/** View switch: an icon and the view's name, like the scope switch on My Work. */
function ViewLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <>
      <span className="flex [&_svg]:size-3.5">{icon}</span>
      {label}
    </>
  );
}

function TimelinePanel({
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
      aria-label="Tasks"
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-inset pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 border-0 px-2.5">
          <ChecklistIcon className="text-muted" />
          Tasks <span className="text-muted">{steps.length}</span>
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
        <time dateTime="2026-12-03" className="ml-auto text-sm text-muted">
          Thu, Dec 3
        </time>
        <Toolbar aria-label="Display" className="ml-1">
          <Tooltip content="Filter">
            <ToolbarButton aria-label="Filter">
              <FilterIcon />
            </ToolbarButton>
          </Tooltip>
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
        </Toolbar>
        <Button render={<ScreenLink to="/new-task" />}>New task</Button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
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
      </div>
    </section>
  );
}

const actions: Record<
  string,
  { title: string; time: string; status: "complete" | "current" | "upcoming" }[]
> = {
  rule: [
    { title: "Read Discount.kt and the refund flow", time: "2:31 PM", status: "complete" },
    { title: "Found two rules that give different totals", time: "2:38 PM", status: "complete" },
    { title: "Asked you which rule refunds follow", time: "2:44 PM", status: "current" },
    { title: "Apply the rule and rerun RefundTest", time: "", status: "upcoming" },
  ],
};

function StepPanel({
  step,
  onClose,
  width,
}: {
  step: Step;
  onClose: () => void;
  width: PanelWidth;
}) {
  const list = actions[step.id] ?? [
    {
      title: `Started ${step.title.toLowerCase()}`,
      time: formatClock(step.start),
      status: "complete" as const,
    },
  ];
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
          open={step.task === rounding ? "/chat" : undefined}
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
            <span className="tabular-nums">
              {formatClock(step.start)}
              {step.end ? ` – ${formatClock(step.end)}` : ""}
            </span>
            {step.end ? (
              <span className="text-muted tabular-nums">· {step.end - step.start} min</span>
            ) : null}
          </Property>
          <Property label="Linked" icon={<PullRequestIcon />}>
            <Badge className="[&_b]:text-fg">
              shop-api <b className="font-medium">#318</b>
            </Badge>
          </Property>
        </dl>
        {step.status === "needs" ? (
          <div className="mt-4">
            <AskCard
              agent="Claude"
              question="Should a refund round each line item, or the order total once?"
              answers={["Once, on the order total", "On each line item"]}
            />
          </div>
        ) : null}
        <h3 className="mt-5 mb-2 text-xs font-medium text-muted">Activity</h3>
        <Timeline aria-label="Step activity">
          {list.map((item) => (
            <TimelineItem
              key={item.title}
              title={item.title}
              time={item.time}
              status={item.status}
            />
          ))}
        </Timeline>
      </div>
      <div className="p-2 pt-0">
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
  const step = steps.find((s) => s.id === selected) ?? (steps[0] as Step);
  return (
    <ScreenPage title="Task timeline screen" testId="schedule-screen">
      <AirRail active="tasks" />
      {/* Kept mounted while the step fills the window, so the timeline keeps its view. */}
      <div className={details && expanded ? "hidden" : "contents"}>
        <TimelinePanel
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
          step={step}
          onClose={() => showDetails(false)}
          width={{ expanded, onExpandedChange: setExpanded }}
        />
      ) : null}
      <SideToolbar panel={{ label: "Step details", shown: details, onShownChange: showDetails }} />
    </ScreenPage>
  );
}
