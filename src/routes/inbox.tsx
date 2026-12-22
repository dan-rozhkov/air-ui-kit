import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { type AgentName, AgentMark } from "@/catalog/agents";
import { AirRail, currentUser, SideToolbar } from "@/catalog/air-shell";
import { roundingAsk } from "@/catalog/schedule";
import {
  type AskState,
  AskCard,
  HeaderDivider,
  newAsk,
  type PanelWidth,
  Property,
  TaskBar,
} from "@/catalog/work";
import { Avatar } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import {
  BranchIcon,
  BulbIcon,
  ChevronRightIcon,
  ClockIcon,
  DocumentIcon,
  FileIcon,
  FilterIcon,
  InboxIcon,
  LockIcon,
  MonitorIcon,
  PlusIcon,
  PullRequestIcon,
  SlidersIcon,
  TagIcon,
} from "@/ui/icons";
import { PromptInput } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";
import { Timeline, TimelineItem } from "@/ui/timeline";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/inbox")({ component: InboxPage });

// ---------- Status, agents, chips ----------

type Status = WorkStatus;

const me = currentUser;

/** Who holds the task: you, a person, or an agent. */
type Owner =
  | { kind: "you" }
  | { kind: "person"; name: string }
  | { kind: "agent"; name: AgentName };

function OwnerMark({ owner }: { owner: Owner }) {
  if (owner.kind === "agent") return <AgentMark name={owner.name} />;
  return <Avatar name={owner.kind === "you" ? me : owner.name} size="sm" />;
}

/** On a narrower list the due date stays and the other badges give way to the owner's text. */
const secondary = "@max-[720px]/inbox:hidden";

/** Agent run progress: one dot per step, filled up to the current one. */
function StepDots({ done, total }: { done: number; total: number }) {
  return (
    <span
      title={`Step ${done} of ${total}`}
      className="flex shrink-0 items-center gap-0.5 @max-[180px]/owner:sr-only"
    >
      <span className="sr-only">
        Step {done} of {total}
      </span>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "h-1.5 w-2.5 rounded-full",
            i < done - 1 && "bg-status-progress",
            i === done - 1 && "bg-status-progress/60",
            i >= done && "bg-border",
          )}
        />
      ))}
    </span>
  );
}

/** A linked thing (a repo PR, a factory): a neutral Badge with an icon. */
function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Badge className={cn("[&_b]:text-fg [&_svg]:size-3", secondary)}>
      {icon}
      {children}
    </Badge>
  );
}

/** Attached documents: one icon, and the count when there is more than one. */
function DocsChip({ docs }: { docs: string[] }) {
  const label = docs.length === 1 ? docs[0] : `${docs.length} documents: ${docs.join(", ")}`;
  return (
    <span title={docs.join(", ")} aria-label={label} className={cn("flex", secondary)}>
      <Badge className="[&_svg]:size-3">
        <DocumentIcon />
        {docs.length > 1 ? <span aria-hidden="true">{docs.length}</span> : null}
      </Badge>
    </span>
  );
}

function DueChip({ tone, children }: { tone: "error" | "warning"; children: ReactNode }) {
  return (
    <Badge tone={tone} className="[&_svg]:size-3">
      <ClockIcon aria-hidden="true" />
      {children}
    </Badge>
  );
}

// ---------- Inbox data ----------

type Row = {
  id: string;
  title: string;
  owner: Owner;
  /** Bold after the owner: "You" when the next move is yours. */
  ownerLabel: string;
  action?: string;
  /** Muted text after the action, like when it starts. */
  note?: string;
  steps?: { done: number; total: number };
  end?: ReactNode;
  /** The row is arriving in or leaving its group: it grows or folds its height. */
  motion?: "in" | "out";
};

type Group = { status: Status; label: string; count: number; open: boolean; rows: Row[] };

const you: Owner = { kind: "you" };

const baseGroups: Group[] = [
  {
    status: "needs",
    label: "Needs you",
    count: 5,
    open: true,
    rows: [
      {
        id: "rounding",
        title: "Fix discount rounding at checkout",
        owner: you,
        ownerLabel: "You",
        action: "Pick a rounding rule for Claude",
        steps: { done: 3, total: 5 },
        end: (
          <>
            <Chip icon={<BranchIcon />}>fix/discount</Chip>
            <DocsChip docs={["Discount.kt notes", "Test plan"]} />
          </>
        ),
      },
      {
        id: "timeout",
        title: "Ship the cart API timeout fix",
        owner: you,
        ownerLabel: "You",
        action: "Approve merging shop-api #312 into main",
        end: (
          <>
            <Chip icon={<PullRequestIcon />}>
              shop-api <b className="font-medium">#312</b>
            </Chip>
            <DueChip tone="warning">Today</DueChip>
          </>
        ),
      },
      {
        id: "delay-email",
        title: "Email buyers when an order is delayed",
        owner: you,
        ownerLabel: "You",
        action: "Check the delay email copy",
        steps: { done: 5, total: 6 },
        end: (
          <>
            <Chip icon={<PullRequestIcon />}>
              shop-api <b className="font-medium">#298</b>
            </Chip>
            <DocsChip docs={["Email copy", "Delay rules", "Segments", "QA checklist"]} />
          </>
        ),
      },
      {
        id: "ktor",
        title: "Upgrade Ktor to 3.2",
        owner: you,
        ownerLabel: "You",
        action: "Let Codex run Gradle in Docker",
        end: (
          <>
            <DocsChip docs={["Migration notes"]} />
            <DueChip tone="error">3h</DueChip>
          </>
        ),
      },
      {
        id: "keys",
        title: "Rotate the payments API keys",
        owner: you,
        ownerLabel: "You",
        action: "Confirm the rotation window for staging",
        end: <Chip icon={<LockIcon />}>staging</Chip>,
      },
    ],
  },
  {
    status: "review",
    label: "For review",
    count: 1,
    open: true,
    rows: [
      {
        id: "cart-docs",
        title: "Document the cart API",
        owner: { kind: "agent", name: "Gemini" },
        ownerLabel: "",
        action: "Gemini",
        end: <DocsChip docs={["cart-api.md", "Examples"]} />,
      },
    ],
  },
  {
    status: "progress",
    label: "In progress",
    count: 2,
    open: true,
    rows: [
      {
        id: "flaky",
        title: "Find the flaky OrderTest",
        owner: { kind: "agent", name: "Codex" },
        ownerLabel: "",
        action: "Codex",
        steps: { done: 4, total: 8 },
        end: (
          <Chip icon={<PullRequestIcon />}>
            shop-api <b className="font-medium">3 PRs</b>
          </Chip>
        ),
      },
      {
        id: "refunds",
        title: "Check refund edge cases",
        owner: { kind: "person", name: "Mira Holm" },
        ownerLabel: "",
        action: "Mira Holm",
        end: <DocsChip docs={["Refund cases"]} />,
      },
    ],
  },
  {
    status: "queued",
    label: "Queued",
    count: 2,
    open: true,
    rows: [
      {
        id: "gradle",
        title: "Migrate the build to Gradle 9",
        owner: { kind: "agent", name: "Junie" },
        ownerLabel: "",
        action: "Junie",
        note: "Starts Tue 10:00 AM",
      },
      {
        id: "coupons",
        title: "Clean up unused coupon codes",
        owner: { kind: "agent", name: "Junie" },
        ownerLabel: "",
        action: "Junie",
        note: "Starts when #312 is merged",
      },
    ],
  },
  {
    status: "snoozed",
    label: "Snoozed",
    count: 3,
    open: true,
    rows: [
      {
        id: "a11y",
        title: "Audit checkout for screen readers",
        owner: { kind: "agent", name: "Claude" },
        ownerLabel: "",
        action: "Claude",
        note: "Back on Monday",
      },
      {
        id: "locale",
        title: "Add Polish to the storefront",
        owner: { kind: "person", name: "Mira Holm" },
        ownerLabel: "",
        action: "Mira Holm",
        note: "Back after the release",
      },
      {
        id: "cache",
        title: "Cache the product search",
        owner: { kind: "agent", name: "Codex" },
        ownerLabel: "",
        action: "Codex",
        note: "Back Dec 10",
      },
    ],
  },
  { status: "done", label: "Done", count: 27, open: false, rows: [] },
];

/** The Following scope: tasks others hold that you keep an eye on. */
const followingGroups: Group[] = [
  {
    status: "review",
    label: "For review",
    count: 1,
    open: true,
    rows: [
      {
        id: "orders",
        title: "Paginate the orders endpoint",
        owner: { kind: "agent", name: "Codex" },
        ownerLabel: "",
        action: "Codex",
        note: "for Jonas Lindqvist",
        end: (
          <Chip icon={<PullRequestIcon />}>
            shop-api <b className="font-medium">#305</b>
          </Chip>
        ),
      },
    ],
  },
  {
    status: "progress",
    label: "In progress",
    count: 2,
    open: true,
    rows: [
      {
        id: "dark-checkout",
        title: "Add a dark theme to checkout",
        owner: { kind: "agent", name: "Claude" },
        ownerLabel: "",
        action: "Claude",
        note: "for Mira Holm",
        steps: { done: 2, total: 4 },
        end: <Chip icon={<BranchIcon />}>air/dark-checkout</Chip>,
      },
      {
        id: "refunds",
        title: "Check refund edge cases",
        owner: { kind: "person", name: "Mira Holm" },
        ownerLabel: "",
        action: "Mira Holm",
        end: <DocsChip docs={["Refund cases"]} />,
      },
    ],
  },
  {
    status: "queued",
    label: "Queued",
    count: 1,
    open: true,
    rows: [
      {
        id: "gradle",
        title: "Migrate the build to Gradle 9",
        owner: { kind: "agent", name: "Junie" },
        ownerLabel: "",
        action: "Junie",
        note: "Starts Tue 10:00 AM",
      },
    ],
  },
  { status: "done", label: "Done", count: 9, open: false, rows: [] },
];

/**
 * The inbox after you answer Claude's rounding question: the task leaves Needs you and
 * Claude picks it up again, one step further on.
 */
function groupsFor(answer: "open" | "moving" | "moved"): Group[] {
  if (answer === "open") return baseGroups;
  const rounding = baseGroups[0]?.rows[0];
  if (!rounding) return baseGroups;
  const resumed: Row = {
    ...rounding,
    owner: { kind: "agent", name: "Claude" },
    ownerLabel: "",
    action: "Claude",
    steps: { done: 4, total: 5 },
    motion: "in",
  };
  return baseGroups.map((group) => {
    if (group.status === "needs") {
      return {
        ...group,
        count: group.count - 1,
        rows:
          answer === "moving"
            ? group.rows.map((r) => (r.id === rounding.id ? { ...r, motion: "out" as const } : r))
            : group.rows.slice(1),
      };
    }
    if (group.status === "progress") {
      return { ...group, count: group.count + 1, rows: [resumed, ...group.rows] };
    }
    return group;
  });
}

// ---------- Inbox list ----------

function InboxRow({
  row,
  status,
  selected,
  onSelect,
}: {
  row: Row;
  status: Status;
  selected: boolean;
  onSelect: () => void;
}) {
  // Your rows say what to do, the others when the work goes on.
  const detail = row.ownerLabel ? row.action : row.note;
  return (
    <li
      className={cn(
        "col-span-full grid grid-cols-subgrid overflow-hidden",
        row.motion === "in" && "animate-[inbox-row-in_420ms_cubic-bezier(.2,.7,.2,1)_both]",
        row.motion === "out" && "animate-[inbox-row-out_320ms_cubic-bezier(.4,0,.6,1)_both]",
      )}
    >
      <button
        type="button"
        aria-current={selected || undefined}
        onClick={onSelect}
        className={cn(
          "col-span-full grid h-[calc(var(--ui-control)+4px)] grid-cols-subgrid items-center rounded-md pr-3 text-left text-sm",
          "hover:bg-hover aria-current:bg-selection-inactive",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <StatusIcon status={status} className="justify-self-end" />
        <span title={row.title} className="truncate">
          {row.title}
        </span>
        {/* The name always shows whole. Short of room the text after it goes first, while a few
            words of it would still fit, then the step dots. */}
        <span className="@container/owner relative flex min-w-0 items-center gap-2 overflow-hidden">
          <OwnerMark owner={row.owner} />
          {row.ownerLabel ? (
            <b className="shrink-0 font-medium">{row.ownerLabel}</b>
          ) : (
            <span className="shrink-0 text-fg/80">{row.action}</span>
          )}
          {detail ? (
            <span title={detail} className="truncate text-muted @max-[240px]/owner:sr-only">
              {detail}
            </span>
          ) : null}
          {row.steps ? <StepDots {...row.steps} /> : null}
        </span>
        <span className="flex items-center justify-end gap-1.5">{row.end}</span>
      </button>
    </li>
  );
}

function InboxGroup({
  group,
  open,
  onOpenChange,
  selected,
  onSelect,
}: {
  group: Group;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const listId = `inbox-${group.status}`;
  return (
    <li className="col-span-full grid grid-cols-subgrid">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={group.rows.length ? listId : undefined}
        onClick={() => onOpenChange(!open)}
        className={cn(
          "group col-span-full flex h-[calc(var(--ui-control)+4px)] items-center gap-2 rounded-md px-1.5 text-left text-sm hover:bg-hover",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <ChevronRightIcon className="size-3.5 shrink-0 text-muted group-aria-expanded:rotate-90" />
        {/* 12px to the label, as in the rows, so it starts where their titles do. */}
        <StatusIcon status={group.status} className="mr-1" />
        <span className="font-medium">{group.label}</span>
        <span className="text-muted">{group.count}</span>
      </button>
      {open && group.rows.length ? (
        <ul id={listId} aria-label={group.label} className="col-span-full grid grid-cols-subgrid">
          {group.rows.map((row) => (
            <InboxRow
              key={`${group.status}:${row.id}`}
              row={row}
              status={group.status}
              selected={row.id === selected}
              onSelect={() => onSelect(row.id)}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function InboxPanel({ answer }: { answer: "open" | "moving" | "moved" }) {
  const [scope, setScope] = useState("mine");
  const groups = scope === "mine" ? groupsFor(answer) : followingGroups;
  // My work counts what waits for you, Following the tasks still open.
  const counted = groups.filter((g) =>
    scope === "mine" ? g.status === "needs" : g.status !== "done",
  );
  const count = counted.reduce((sum, g) => sum + g.count, 0);
  const [selected, setSelected] = useState("rounding");
  // The groups you opened or closed, by scope and status, so a scope comes back as you left it.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  return (
    <section
      aria-label="Inbox"
      className="@container/inbox flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-2 pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 border-0 px-1.5">
          <InboxIcon className="text-muted" />
          Inbox <span className="text-muted">{count}</span>
        </Button>
        <HeaderDivider />
        <SegmentedControl
          aria-label="Scope"
          className="shrink-0 whitespace-nowrap"
          value={scope}
          onValueChange={setScope}
          options={[
            { value: "mine", label: "My work" },
            {
              value: "following",
              label: (
                <>
                  <BulbIcon className="size-3.5 @max-[560px]/inbox:hidden" />
                  Following
                </>
              ),
            },
          ]}
        />
        <Toolbar aria-label="View" className="ml-auto">
          <Tooltip content="Filter">
            <ToolbarButton aria-label="Filter">
              <FilterIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Display options">
            <ToolbarButton aria-label="Display options">
              <SlidersIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Open on the board">
            <ToolbarButton aria-label="Open on the board">
              <MonitorIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
        <Button render={<ScreenLink to="/new-task" />}>New task</Button>
      </header>
      {/* All rows share these columns: the title takes the width it needs, then the owner. */}
      <div className="min-h-0 flex-1 overflow-auto px-2 pb-2">
        <ul
          aria-label="Tasks"
          className="grid grid-cols-[44px_minmax(10rem,max-content)_minmax(6.5rem,1fr)_auto] gap-x-3"
        >
          {groups.map((group) => {
            const key = `${scope}:${group.status}`;
            return (
              <InboxGroup
                key={key}
                group={group}
                open={toggled[key] ?? group.open}
                onOpenChange={(open) => setToggled((all) => ({ ...all, [key]: open }))}
                selected={selected}
                onSelect={setSelected}
              />
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ---------- Task details ----------

/** What the task has made so far, and what is still to come. */
function outcomesFor(answered: boolean): { title: string; icon: ReactNode; status: Status }[] {
  return [
    { title: "Discount.kt notes", icon: <DocumentIcon />, status: "done" },
    { title: "Test plan", icon: <DocumentIcon />, status: "done" },
    {
      title: "Rounding fix in Discount.kt",
      icon: <FileIcon />,
      status: answered ? "progress" : "needs",
    },
    { title: "Pull request shop-api #318", icon: <PullRequestIcon />, status: "todo" },
  ];
}

function DetailsPanel({
  ask,
  onAskChange,
  onClose,
  onAnswer,
  width,
}: {
  ask: AskState;
  onAskChange: (ask: AskState) => void;
  onClose: () => void;
  onAnswer: () => void;
  width: PanelWidth;
}) {
  const answered = ask.sent;
  return (
    <section
      aria-label="Task details"
      className={cn(
        "flex w-[460px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel",
        width.expanded && "w-auto min-w-0 flex-1",
      )}
    >
      <div className="min-h-0 flex-1 overflow-auto px-pad pt-3">
        <TaskBar
          path="shop-api / Checkout"
          open="/chat"
          onClose={onClose}
          width={width}
          className="-mx-2"
        />
        <h2 className="mt-2 text-lg font-semibold">Fix discount rounding at checkout</h2>
        <p className="mt-1 flex gap-3 text-xs text-muted">
          <span>Created Dec 1</span>
          <span>Updated 25m ago</span>
        </p>
        <p className="mt-3 text-sm">
          Percentage discounts are rounded on every line item, so a three-item cart can come out a
          cent off the order total in Discount.kt.
        </p>
        <button
          type="button"
          className={cn("mt-1 rounded-sm text-sm text-muted hover:text-fg", focusRing)}
        >
          Show more
        </button>
        <dl className="mt-3 grid grid-cols-[128px_minmax(0,1fr)] text-sm">
          <Property label="Status" icon={<StatusIcon status={answered ? "progress" : "needs"} />}>
            {answered ? "In progress" : "Needs you"}
          </Property>
          <Property label="Assignee" icon={<AgentMark name="Claude" />}>
            Claude
          </Property>
          <Property label="Labels" icon={<TagIcon />}>
            <Badge>checkout</Badge>
            <Badge>bug</Badge>
          </Property>
          <Property label="Followers" icon={<Avatar name={me} size="sm" />}>
            You
            <Button variant="ghost" icon aria-label="Add follower" className="size-6 text-muted">
              <PlusIcon />
            </Button>
          </Property>
        </dl>
        <button
          type="button"
          className={cn("mt-1 h-8 rounded-sm text-sm text-muted hover:text-fg", focusRing)}
        >
          More details
        </button>
        <Tabs defaultValue="asks" className="mt-2">
          <TabsList>
            <TabsTab value="asks">
              Asks <span className="ml-1 text-muted">1</span>
            </TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
            <TabsTab value="outcomes">
              Outcomes <span className="ml-1 text-muted">4</span>
            </TabsTab>
            <TabsTab value="workflow">Workflow</TabsTab>
          </TabsList>
          <TabsPanel value="asks" className="py-3 outline-none">
            <AskCard
              {...roundingAsk}
              count="1 of 2"
              state={ask}
              onStateChange={onAskChange}
              onSubmit={onAnswer}
            />
          </TabsPanel>
          <TabsPanel value="activity" className="py-3 text-sm text-muted">
            Claude edited Discount.kt · 25m ago
          </TabsPanel>
          <TabsPanel value="outcomes" className="py-3">
            <ul aria-label="Outcomes" className="grid text-sm">
              {outcomesFor(answered).map((outcome) => (
                <li key={outcome.title} className="flex h-8 items-center gap-2">
                  <span className="flex text-muted">{outcome.icon}</span>
                  <span className="truncate">{outcome.title}</span>
                  <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-muted">
                    <StatusIcon status={outcome.status} />
                    {statusLabels[outcome.status]}
                  </span>
                </li>
              ))}
            </ul>
          </TabsPanel>
          <TabsPanel value="workflow" className="py-3 text-sm">
            <Timeline aria-label="Workflow steps">
              <TimelineItem status="complete" title="Read the cart code" />
              <TimelineItem status="complete" title="Reproduce the cent-off total" />
              {/* Waiting for you is not work in progress, so no spinner. */}
              <TimelineItem
                status={answered ? "complete" : undefined}
                title="Pick the rounding rule"
                time={
                  answered ? undefined : (
                    <span className="flex items-center gap-1.5">
                      <StatusIcon status="needs" />
                      Needs you
                    </span>
                  )
                }
              />
              <TimelineItem
                status={answered ? "current" : "upcoming"}
                title="Fix Discount.kt and run the tests"
              />
              <TimelineItem status="upcoming" title="Review the pull request" />
            </Timeline>
          </TabsPanel>
        </Tabs>
      </div>
      <div className="px-pad pb-pad">
        <PromptInput
          aria-label="Comment"
          placeholder="Leave a comment…"
          triggers={[
            {
              char: "@",
              items: [
                { value: "discount", label: "Discount.kt", icon: <FileIcon /> },
                { value: "order-test", label: "OrderTest.kt", icon: <FileIcon /> },
              ],
            },
          ]}
          onSubmit={() => {}}
        />
      </div>
    </section>
  );
}

function InboxPage() {
  const [details, setDetails] = useState(true);
  const [expanded, setExpanded] = useState(false);
  // A panel that closes comes back at its own width.
  const showDetails = (shown: boolean) => {
    setDetails(shown);
    if (!shown) setExpanded(false);
  };
  // Kept here, so the draft and the sent answer outlast the Asks tab and the details panel.
  const [ask, setAsk] = useState(newAsk);
  const [answer, setAnswer] = useState<"open" | "moving" | "moved">("open");
  return (
    <ScreenPage title="Inbox screen" testId="inbox-screen">
      <AirRail active="inbox" />
      {/* Kept mounted while the details fill the window, so the list keeps its scope and selection. */}
      <div className={details && expanded ? "hidden" : "contents"}>
        <InboxPanel answer={answer} />
      </div>
      {details ? (
        <DetailsPanel
          ask={ask}
          onAskChange={setAsk}
          width={{ expanded, onExpandedChange: setExpanded }}
          onClose={() => showDetails(false)}
          onAnswer={() => {
            setAnswer("moving");
            setTimeout(() => setAnswer("moved"), 320);
          }}
        />
      ) : null}
      <SideToolbar panel={{ label: "Task details", shown: details, onShownChange: showDetails }} />
    </ScreenPage>
  );
}
