import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AgentMark } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { NOW, OwnerMark, ownerName, type Step, steps, t } from "@/catalog/schedule";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { formatClock, Gantt } from "@/ui/gantt";
import {
  BoardIcon,
  ChevronRightIcon,
  CloseIcon,
  FileIcon,
  FolderIcon,
  GanttIcon,
  ListIcon,
  PullRequestIcon,
} from "@/ui/icons";
import { PromptInput } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { Timeline, TimelineItem } from "@/ui/timeline";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/schedule")({ component: SchedulePage });

/** View switch: one icon per view, named for screen readers. */
function ViewLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span title={label} className="flex">
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}

function TimelinePanel({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [view, setView] = useState("timeline");
  return (
    <section
      aria-label="Tasks"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-separator px-pad">
        <nav aria-label="Breadcrumbs" className="flex min-w-0 items-center gap-2 text-sm">
          <FolderIcon className="text-muted" />
          <span className="text-muted">shop-api</span>
          <ChevronRightIcon className="size-3.5 text-muted" />
          <span aria-current="page" className="font-medium">
            Tasks
          </span>
        </nav>
        <time dateTime="2026-12-03" className="ml-auto text-sm text-muted">
          Thu, Dec 3
        </time>
        <SegmentedControl
          aria-label="View"
          value={view}
          onValueChange={setView}
          className="ml-2"
          options={[
            { value: "list", label: <ViewLabel icon={<ListIcon />} label="List" /> },
            { value: "board", label: <ViewLabel icon={<BoardIcon />} label="Board" /> },
            { value: "timeline", label: <ViewLabel icon={<GanttIcon />} label="Timeline" /> },
          ]}
        />
      </header>
      <div className="min-h-0 flex-1 overflow-hidden">
        <Gantt
          className="h-full"
          aria-label="Steps today"
          from={t(11, 50)}
          to={t(18, 0)}
          now={NOW}
          selected={selected}
          onSelect={onSelect}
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className="flex h-8 items-center text-muted">{label}</dt>
      <dd className="flex h-8 min-w-0 items-center gap-2">{children}</dd>
    </div>
  );
}

function StepPanel({ step, onClose }: { step: Step; onClose: () => void }) {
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
      className="flex w-[400px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <div className="min-h-0 flex-1 overflow-auto p-pad">
        <header className="flex items-center gap-2 text-sm text-muted">
          <span className="min-w-0 truncate">{step.task}</span>
          <Toolbar aria-label="Step actions" className="-my-1 -mr-1.5 ml-auto">
            <Tooltip content="Close">
              <ToolbarButton aria-label="Close" onClick={onClose}>
                <CloseIcon />
              </ToolbarButton>
            </Tooltip>
          </Toolbar>
        </header>
        <h2 className="mt-2 text-xl font-semibold text-balance">{step.title}</h2>
        <dl className="mt-3 grid grid-cols-[112px_minmax(0,1fr)] text-sm">
          <Field label="Status">
            <StatusIcon status={step.status} />
            {statusLabels[step.status as WorkStatus]}
          </Field>
          <Field label="Owner">
            <OwnerMark owner={step.owner} />
            {ownerName(step.owner)}
          </Field>
          <Field label="Time">
            <span className="tabular-nums">
              {formatClock(step.start)}
              {step.end ? ` – ${formatClock(step.end)}` : ""}
            </span>
            {step.end ? (
              <span className="text-muted tabular-nums">· {step.end - step.start} min</span>
            ) : null}
          </Field>
          <Field label="Linked">
            <Badge className="[&_b]:text-fg [&_svg]:size-3">
              <PullRequestIcon />
              shop-api <b className="font-medium">#318</b>
            </Badge>
          </Field>
        </dl>
        {step.status === "needs" ? (
          <div className="mt-4 grid gap-3 rounded-lg border border-separator bg-bg p-3">
            <p className="text-sm">
              <AgentMark name="Claude" className="mr-2 inline-grid align-[-5px]" />
              Should a refund round each line item, or the order total once?
            </p>
            <div className="flex justify-end gap-2">
              <Button>Line items</Button>
              <Button variant="primary">Order total</Button>
            </div>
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
  const step = steps.find((s) => s.id === selected) ?? (steps[0] as Step);
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-lg font-semibold">Task timeline screen</h1>
      <div className="overflow-x-auto">
        <div
          data-testid="schedule-screen"
          className="flex h-[920px] w-[1480px] gap-2 rounded-lg bg-bg p-2"
        >
          <AirRail active="tasks" />
          <TimelinePanel
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              setDetails(true);
            }}
          />
          {details ? <StepPanel step={step} onClose={() => setDetails(false)} /> : null}
          <SideToolbar
            panel={{ label: "Step details", shown: details, onShownChange: setDetails }}
          />
        </div>
      </div>
    </div>
  );
}
