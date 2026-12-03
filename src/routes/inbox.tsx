import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AirRail, currentUser, SideToolbar } from "@/catalog/air-shell";
import { Avatar } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import {
  BranchIcon,
  BulbIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ClockIcon,
  CloseIcon,
  DocumentIcon,
  FileIcon,
  FilterIcon,
  FolderIcon,
  InboxIcon,
  LockIcon,
  MonitorIcon,
  PencilIcon,
  PlusIcon,
  PullRequestIcon,
  ReturnIcon,
  SlidersIcon,
  SnoozeIcon,
  TagIcon,
  UserPlusIcon,
} from "@/ui/icons";
import { Input } from "@/ui/input";
import { PromptInput } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/inbox")({ component: InboxPage });

// ---------- Status, agents, chips ----------

type Status = "needs" | "review" | "progress" | "queued" | "snoozed" | "done";

/** Group status marks: each is a 16px drawing in its own colour. */
function StatusIcon({ status }: { status: Status }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", "aria-hidden": true } as const;
  switch (status) {
    case "needs":
      return (
        <svg {...common} className="shrink-0 text-accent">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="3" fill="currentColor" />
        </svg>
      );
    case "review":
      return (
        <svg {...common} className="shrink-0 text-chart-4">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M5.5 4.75h5M5.5 11.25h5M6 4.75c0 2 4 2.25 4 3.25S6 9.25 6 11.25M10 4.75c0 2-4 2.25-4 3.25s4 1.25 4 3.25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      );
    case "progress":
      return (
        <svg {...common} className="shrink-0 text-chart-2">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
        </svg>
      );
    case "queued":
      return (
        <svg {...common} className="shrink-0 text-muted">
          <circle
            cx="8"
            cy="8"
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="1.6 2.1"
          />
        </svg>
      );
    case "snoozed":
      return <SnoozeIcon className="shrink-0 text-muted" />;
    case "done":
      return (
        <svg {...common} className="shrink-0 text-success">
          <circle cx="8" cy="8" r="6.5" fill="currentColor" />
          <path
            d="m5.25 8.25 1.9 1.9 3.6-3.9"
            fill="none"
            stroke="var(--panel)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

// Agents are the kit's coding agents; logos stay one colour on a tinted square.
const agents = {
  Claude: { icon: <ClaudeLogo />, hue: "text-chart-2 bg-chart-2/15" },
  Codex: { icon: <CodexLogo />, hue: "text-fg bg-hover" },
  Junie: { icon: <JunieLogo />, hue: "text-chart-5 bg-chart-5/15" },
  Gemini: { icon: <GeminiLogo />, hue: "text-chart-1 bg-chart-1/15" },
} as const;
type AgentName = keyof typeof agents;

/** An agent: its logo on a tinted circle, the size of a small avatar. */
function AgentMark({ name, className }: { name: AgentName; className?: string }) {
  const agent = agents[name];
  return (
    <span
      title={name}
      className={cn(
        "inline-grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3",
        agent.hue,
        className,
      )}
    >
      {agent.icon}
    </span>
  );
}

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
};

type Group = { status: Status; label: string; count: number; open: boolean; rows: Row[] };

const you: Owner = { kind: "you" };

const groups: Group[] = [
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
        action: "Let Codex run npm ci in Docker",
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
  { status: "snoozed", label: "Snoozed", count: 3, open: false, rows: [] },
  { status: "done", label: "Done", count: 27, open: false, rows: [] },
];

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
    <li>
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
              key={row.id}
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

function InboxPanel() {
  const [scope, setScope] = useState("mine");
  const [selected, setSelected] = useState("rounding");
  return (
    <section
      aria-label="Inbox"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex items-center gap-2 px-3 pt-3 pb-2">
        <Button variant="ghost" className="min-w-0 gap-2 px-2.5">
          <InboxIcon className="text-muted" />
          Inbox <span className="text-muted">5</span>
        </Button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />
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
        <Button>New task</Button>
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

/** A task property. Every value starts with a 20px icon box, so the text lines up. */
function Property({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="contents">
      <dt className="flex h-8 items-center text-muted">{label}</dt>
      <dd className="flex h-8 min-w-0 items-center gap-2">
        <span className="inline-grid size-5 shrink-0 place-items-center text-muted">{icon}</span>
        {children}
      </dd>
    </div>
  );
}

const answers = [
  "Once, on the order total",
  "On each line item, as today",
  "Follow the payment provider's rule",
];

/** Keycap for an answer's shortcut, or an icon in its place. */
function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid size-6 shrink-0 place-items-center rounded-md border border-border bg-panel font-sans text-xs text-muted [&_svg]:size-3.5">
      {children}
    </kbd>
  );
}

function AskCard() {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <article
      aria-label="Claude asked you"
      className="grid gap-3 rounded-lg border border-separator bg-bg p-3"
    >
      <header className="-my-1 flex items-center gap-2 text-sm">
        <AgentMark name="Claude" />
        <span>Claude asked you</span>
        <span className="ml-auto text-xs text-muted">1 of 2</span>
        <Button variant="ghost" icon aria-label="Collapse question" className="-mr-1.5 text-muted">
          <ChevronDownIcon />
        </Button>
      </header>
      <h3 className="text-base font-medium text-pretty">
        Where should the percentage discount be rounded?
      </h3>
      <ul aria-label="Answers" className="grid gap-0.5">
        {answers.map((text, i) => (
          <li key={text}>
            <button
              type="button"
              aria-pressed={answer === i}
              onClick={() => setAnswer(i)}
              className={cn(
                "flex h-control w-full items-center gap-3 rounded-md px-1 text-left text-sm hover:bg-hover aria-pressed:bg-selection",
                focusRing,
              )}
            >
              <Keycap>{i + 1}</Keycap>
              {text}
            </button>
          </li>
        ))}
        <li className="flex items-center gap-3 px-1 pt-1 text-sm">
          <Keycap>
            <PencilIcon />
          </Keycap>
          <span>Other</span>
          <Input aria-label="Other answer" placeholder="Type your answer" className="flex-1" />
        </li>
      </ul>
      <footer className="flex items-center gap-1 pt-1">
        <Button variant="ghost" className="-ml-2.5 min-w-0 px-2.5">
          Skip
        </Button>
        <Button variant="ghost" className="ml-auto min-w-0 px-2.5">
          Reassign
        </Button>
        <Button variant="primary" disabled={answer === null}>
          Submit
          <ReturnIcon className="size-3.5 opacity-70" />
        </Button>
      </footer>
    </article>
  );
}

function DetailsPanel({ onClose }: { onClose: () => void }) {
  return (
    <section
      aria-label="Task details"
      className="flex w-[460px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <div className="min-h-0 flex-1 overflow-auto px-pad pt-3">
        <header className="-mx-2 flex items-center gap-1">
          <Toolbar aria-label="Navigate tasks">
            <ToolbarButton aria-label="Previous task">
              <ChevronUpIcon />
            </ToolbarButton>
            <ToolbarButton aria-label="Next task">
              <ChevronDownIcon />
            </ToolbarButton>
          </Toolbar>
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <FolderIcon />
            shop-api / Checkout
          </span>
          <Toolbar aria-label="Task actions" className="ml-auto">
            <Tooltip content="Add followers">
              <ToolbarButton aria-label="Add followers">
                <UserPlusIcon />
              </ToolbarButton>
            </Tooltip>
            <Tooltip content="Close">
              <ToolbarButton aria-label="Close" onClick={onClose}>
                <CloseIcon />
              </ToolbarButton>
            </Tooltip>
          </Toolbar>
        </header>
        <h2 className="mt-2 text-xl font-semibold">Fix discount rounding at checkout</h2>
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
          <Property label="Status" icon={<StatusIcon status="needs" />}>
            Needs you
          </Property>
          <Property
            label="Assignee"
            icon={<AgentMark name="Claude" className="bg-hover text-fg" />}
          >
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
            <AskCard />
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
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-lg font-semibold">Inbox screen</h1>
      <div className="overflow-x-auto">
        <div
          data-testid="inbox-screen"
          className="flex h-[920px] w-[1480px] gap-2 rounded-lg bg-bg p-2"
        >
          <AirRail active="inbox" />
          <InboxPanel />
          {details ? <DetailsPanel onClose={() => setDetails(false)} /> : null}
          <SideToolbar
            panel={{ label: "Task details", shown: details, onShownChange: setDetails }}
          />
        </div>
      </div>
    </div>
  );
}
