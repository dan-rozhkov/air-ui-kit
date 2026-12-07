import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { type ReactNode, useState } from "react";
import { type AgentName, AgentMark } from "@/catalog/agents";
import { AirRail, currentUser, SideToolbar } from "@/catalog/air-shell";
import { AskCard, HeaderDivider, type PanelWidth, Property, TaskBar } from "@/catalog/work";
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
import { StatusIcon, type WorkStatus } from "@/ui/status-icon";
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

/** Agent run progress: one dot per step, filled up to the current one. */
function StepDots({ done, total }: { done: number; total: number }) {
  return (
    <span title={`Step ${done} of ${total}`} className="flex shrink-0 items-center gap-0.5">
      <span className="sr-only">
        Step {done} of {total}
      </span>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={cn(
            "h-1.5 w-2.5 rounded-full",
            i < done - 1 && "bg-chart-2",
            i === done - 1 && "bg-chart-2/60",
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
    <Badge className="[&_b]:text-fg [&_svg]:size-3">
      {icon}
      {children}
    </Badge>
  );
}

/** Attached documents: one icon, and the count when there is more than one. */
function DocsChip({ docs }: { docs: string[] }) {
  const label = docs.length === 1 ? docs[0] : `${docs.length} documents: ${docs.join(", ")}`;
  return (
    <span title={docs.join(", ")} aria-label={label} className="flex">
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
            <DueChip tone="error">Today</DueChip>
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
            <DueChip tone="warning">3h</DueChip>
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
  return (
    <li
      className={cn(
        "overflow-hidden",
        row.motion === "in" && "animate-[inbox-row-in_420ms_cubic-bezier(.2,.7,.2,1)_both]",
        row.motion === "out" && "animate-[inbox-row-out_320ms_cubic-bezier(.4,0,.6,1)_both]",
      )}
    >
      <button
        type="button"
        aria-current={selected || undefined}
        onClick={onSelect}
        className={cn(
          "grid h-[calc(var(--ui-control)+4px)] w-full grid-cols-[16px_minmax(0,232px)_minmax(0,1fr)_auto] items-center gap-x-3 rounded-md pr-3 pl-7 text-left text-sm",
          "hover:bg-hover aria-current:bg-selection-inactive",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <StatusIcon status={status} />
        <span className="truncate">{row.title}</span>
        <span className="flex min-w-0 items-center gap-2">
          <OwnerMark owner={row.owner} />
          {row.ownerLabel ? <b className="shrink-0 font-medium">{row.ownerLabel}</b> : null}
          {row.action ? (
            <span
              className={cn(
                "min-w-0 truncate",
                row.ownerLabel ? "text-muted" : "shrink-0 text-fg/80",
              )}
            >
              {row.action}
            </span>
          ) : null}
          {row.note ? <span className="truncate text-muted">{row.note}</span> : null}
          {row.steps ? <StepDots {...row.steps} /> : null}
        </span>
        <span className="flex items-center justify-end gap-1.5">{row.end}</span>
      </button>
    </li>
  );
}

function InboxGroup({
  group,
  selected,
  onSelect,
}: {
  group: Group;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(group.open);
  const listId = `inbox-${group.status}`;
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={group.rows.length ? listId : undefined}
        onClick={() => setOpen(!open)}
        className={cn(
          "group flex h-[calc(var(--ui-control)+4px)] w-full items-center gap-2 rounded-md px-1.5 text-left text-sm hover:bg-hover",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <ChevronRightIcon className="size-3.5 shrink-0 text-muted transition-transform duration-150 group-aria-expanded:rotate-90 motion-reduce:transition-none" />
        <StatusIcon status={group.status} />
        <span className="font-medium">{group.label}</span>
        <span className="text-muted">{group.count}</span>
      </button>
      {open && group.rows.length ? (
        <ul id={listId} aria-label={group.label}>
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
  const groups = groupsFor(answer);
  const waiting = groups.find((g) => g.status === "needs")?.count ?? 0;
  const [scope, setScope] = useState("mine");
  const [selected, setSelected] = useState("rounding");
  return (
    <section
      aria-label="Inbox"
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 px-2.5">
          <InboxIcon className="text-muted" />
          Inbox <span className="text-muted">{waiting}</span>
        </Button>
        <HeaderDivider />
        <SegmentedControl
          aria-label="Scope"
          value={scope}
          onValueChange={setScope}
          options={[
            { value: "mine", label: "My Work" },
            {
              value: "following",
              label: (
                <>
                  <BulbIcon className="size-3.5" />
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
      <ul aria-label="Tasks" className="min-h-0 flex-1 overflow-auto px-2 pb-2">
        {groups.map((group) => (
          <InboxGroup key={group.status} group={group} selected={selected} onSelect={setSelected} />
        ))}
      </ul>
    </section>
  );
}

// ---------- Task details ----------

const answers = [
  "Once, on the order total",
  "On each line item, as today",
  "Follow the payment provider's rule",
];

function DetailsPanel({
  onClose,
  onAnswer,
  width,
}: {
  onClose: () => void;
  onAnswer: () => void;
  width: PanelWidth;
}) {
  const [answered, setAnswered] = useState(false);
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
          <span>Updated 25 min ago</span>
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
              agent="Claude"
              count="1 of 2"
              question="Where should the percentage discount be rounded?"
              answers={answers}
              onSubmit={() => {
                setAnswered(true);
                onAnswer();
              }}
            />
          </TabsPanel>
          <TabsPanel value="activity" className="py-3 text-sm text-muted">
            Claude edited Discount.kt · 25 min ago
          </TabsPanel>
          <TabsPanel value="outcomes" className="py-3 text-sm text-muted">
            4 outcomes
          </TabsPanel>
          <TabsPanel value="workflow" className="py-3 text-sm text-muted">
            Plan → Fix → Test → Review
          </TabsPanel>
        </Tabs>
      </div>
      <div className="p-2 pt-0">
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
