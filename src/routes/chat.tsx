import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { AirRail, type SideTool, SideToolbar } from "@/catalog/air-shell";
import { changedFiles, diffs } from "@/catalog/changes";
import { projectFiles } from "@/catalog/project";
import { ExpandButton, type PanelWidth } from "@/catalog/work";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import { CodeBlock } from "@/ui/code-block";
import { ChangesList, DiffView, diffLanguage, diffStats } from "@/ui/diff";
import {
  BranchIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloudIcon,
  CommentIcon,
  CommitIcon,
  DiffIcon,
  FileIcon,
  FilterIcon,
  FolderIcon,
  MoreIcon,
  PlusIcon,
  PullRequestIcon,
  SearchIcon,
  ShieldIcon,
  TerminalIcon,
} from "@/ui/icons";
import { Input } from "@/ui/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { PermissionRequest } from "@/ui/permission";
import { PromptInput, PromptMessage, type PromptTrigger } from "@/ui/prompt";
import { SegmentedControl } from "@/ui/segmented";
import { type Task, TaskList, type TaskStatus } from "@/ui/task-list";
import { Terminal } from "@/ui/terminal";
import { Timeline, TimelineItem } from "@/ui/timeline";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";
import { Tree } from "@/ui/tree";

export const Route = createFileRoute("/chat")({ component: ChatPage });

// ---------- Sample data ----------

const E = "\x1b";
const DISCOUNT = "src/main/kotlin/shop/cart/Discount.kt";
const TEST = "src/test/kotlin/shop/cart/DiscountTest.kt";
const GRADLE = "build.gradle.kts";

const triggers: PromptTrigger[] = [
  {
    char: "@",
    items: [
      { value: DISCOUNT, label: "Discount.kt", icon: <FileIcon />, hint: "shop/cart" },
      { value: TEST, label: "DiscountTest.kt", icon: <FileIcon />, hint: "shop/cart" },
      {
        value: "src/main/kotlin/shop/checkout/CheckoutService.kt",
        label: "CheckoutService.kt",
        icon: <FileIcon />,
        hint: "shop/checkout",
      },
      { value: GRADLE, label: "build.gradle.kts", icon: <FileIcon /> },
    ],
  },
  {
    char: "/",
    boundary: "start",
    items: [
      { value: "review", label: "review", hint: "Review the task's changes" },
      { value: "compact", label: "compact", hint: "Summarise the chat so far" },
      { value: "plan", label: "plan", hint: "Plan before changing code" },
    ],
  },
];

const testRun = [
  `${E}[2m$ ./gradlew test --tests "shop.cart.*"${E}[0m`,
  "> Task :compileKotlin",
  "> Task :compileTestKotlin",
  "> Task :test",
  "",
  `CartServiceTest > totals the cart ${E}[32mPASSED${E}[0m`,
  `CartServiceTest > applies a discount to every line ${E}[32mPASSED${E}[0m`,
  `DiscountTest > rounds half up to cents ${E}[32mPASSED${E}[0m`,
  `DiscountTest > zero percent has no label ${E}[32mPASSED${E}[0m`,
  "",
  `${E}[1m4 tests completed${E}[0m`,
  `${E}[1;32mBUILD SUCCESSFUL${E}[0m in 14s`,
];

const detektRun = [
  `${E}[2m$ ./gradlew detekt${E}[0m`,
  "> Task :detekt",
  "",
  `${E}[36mComplexity Report:${E}[0m 0 issues in 41 files`,
  `${E}[1;32mBUILD SUCCESSFUL${E}[0m in 9s`,
];

const totals = changedFiles.reduce(
  (sum, f) => ({ added: sum.added + f.added, removed: sum.removed + f.removed }),
  { added: 0, removed: 0 },
);

/** Session phases of the task in this mockup. */
type Phase = "waiting" | "running" | "done" | "thinking" | "stopped";

const taskStatus: Record<Phase, TaskStatus> = {
  waiting: "input",
  running: "running",
  thinking: "running",
  done: "done",
  stopped: "suspended",
};

// ---------- Small pieces ----------

/** Inline code in agent text: mono, in the editor's keyword colour, no fill. */
function C({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[0.92em] text-syntax-keyword">{children}</code>;
}

function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-3 shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/** Added and removed line counts, in the diff colours. */
function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="flex shrink-0 gap-1.5 font-mono text-xs tabular-nums">
      <span className="text-diff-added">+{added}</span>
      <span className="text-diff-removed">−{removed}</span>
    </span>
  );
}

/** Files are named after the last part of their path. */
const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/**
 * A finished stretch of agent work: "Processed" with a check, folded. Open it to
 * see each tool call the agent made in that stretch.
 */
function Processed({ steps, children }: { steps: ReactNode; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-1.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "group -ml-1 flex h-row items-center gap-1.5 justify-self-start rounded-sm px-1 text-sm text-muted hover:text-fg",
          focusRing,
        )}
      >
        <CheckIcon className="size-3.5" />
        Processed
        <ChevronRightIcon className="size-3.5 opacity-0 transition-[rotate,opacity] duration-100 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-expanded:rotate-90 group-aria-expanded:opacity-100 motion-reduce:transition-none" />
      </button>
      {open ? (
        <Timeline aria-label="Steps" className="pt-1 pb-2 pl-1 text-sm">
          {steps}
        </Timeline>
      ) : null}
      {children}
    </div>
  );
}

/** A file the agent edited: icon, name and counts; opens to the diff. */
function EditedFile({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const hunks = diffs[path] ?? [];
  const stats = diffStats(hunks);
  return (
    <li className="overflow-hidden rounded-md bg-hover/60">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "group flex h-control w-full items-center gap-2 rounded-md px-2.5 text-left text-sm hover:bg-hover",
          focusRing,
          "focus-visible:-outline-offset-2",
        )}
      >
        <FileIcon className="shrink-0 text-link" />
        <span className="truncate">{nameOf(path)}</span>
        <Counts {...stats} />
        <ChevronDownIcon className="ml-auto size-3.5 shrink-0 text-muted transition-transform duration-100 group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      </button>
      {open ? (
        <div className="max-h-72 overflow-auto border-t border-separator">
          <DiffView
            path={path}
            hunks={hunks}
            language={diffLanguage(path)}
            className="rounded-none border-0"
          />
        </div>
      ) : null}
    </li>
  );
}

/** A shell command the agent ran: the command in mono, its result; opens to the output. */
function RanCommand({
  command,
  lines,
  time,
  defaultOpen = false,
}: {
  command: string;
  lines: string[];
  time: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="grid gap-1.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "group flex h-control w-full items-center gap-2 rounded-md bg-hover/60 px-2.5 text-left text-sm hover:bg-hover",
          focusRing,
        )}
      >
        <TerminalIcon className="shrink-0 text-muted" />
        <span className="shrink-0 text-muted">Ran</span>
        <code className="min-w-0 truncate font-mono text-[12.5px]">{command}</code>
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <Badge tone="success">Exit 0</Badge>
          <span className="text-xs text-muted tabular-nums">{time}</span>
          <ChevronDownIcon className="size-3.5 text-muted transition-transform duration-100 group-aria-expanded:rotate-180 motion-reduce:transition-none" />
        </span>
      </button>
      {open ? (
        <Terminal aria-label={`Output of ${command}`} lines={lines} className="h-auto max-h-56" />
      ) : null}
    </div>
  );
}

/** The plan the agent keeps while it works. */
function Plan({ phase }: { phase: Phase }) {
  const detekt = phase === "waiting" || phase === "running" ? "current" : "complete";
  const done = detekt === "complete" ? 5 : 4;
  return (
    <section
      aria-label="Plan"
      className="grid gap-2.5 rounded-lg border border-separator bg-card p-3"
    >
      <header className="flex items-baseline gap-2 text-sm">
        <span className="font-medium">Plan</span>
        <span className="text-xs text-muted">{done} of 5 done</span>
      </header>
      <Timeline aria-label="Plan steps" className="text-sm">
        <TimelineItem status="complete" title="Round the discount to cents in Discount.apply" />
        <TimelineItem status="complete" title="Drop the label for a 0% discount" />
        <TimelineItem status="complete" title="Add DiscountTest for the rounding cases" />
        <TimelineItem status="complete" title="Run the cart tests" />
        <TimelineItem status={detekt} title="Run detekt on the changed files" />
      </Timeline>
    </section>
  );
}

/** One line under the chat with what the agent is doing now. */
function AgentStatus({ phase }: { phase: Phase }) {
  if (phase === "done") return null;
  const content: Record<Exclude<Phase, "done">, ReactNode> = {
    waiting: (
      <>
        <ShieldIcon className="text-warning" />
        Waiting for your answer
      </>
    ),
    running: (
      <>
        <Spinner />
        Running detekt
      </>
    ),
    thinking: (
      <>
        <Spinner />
        Baking
      </>
    ),
    stopped: (
      <>
        <span aria-hidden="true" className="size-2 rounded-xs bg-muted" />
        Stopped by you
      </>
    ),
  };
  return (
    <output aria-label="Agent status" className="flex h-row items-center gap-2 text-sm text-muted">
      {content[phase]}
    </output>
  );
}

// ---------- Left: rail and task sidebar ----------

const otherTasks: Task[] = [
  {
    value: "orders",
    title: "Paginate the orders endpoint",
    status: "done",
    icon: <CodexLogo />,
    meta: "Review required · +128 −14",
  },
  {
    value: "ktor",
    title: "Upgrade Ktor to 3.2",
    status: "running",
    icon: <JunieLogo />,
    meta: "air/upgrade-ktor · 12 min",
  },
  {
    value: "docs",
    title: "Document the cart API",
    status: "suspended",
    icon: <GeminiLogo />,
    meta: "Resume or add a follow-up",
  },
];

function TasksSidebar({ phase }: { phase: Phase }) {
  const [selected, setSelected] = useState("rounding");
  const tasks: Task[] = [
    {
      value: "rounding",
      title: "Fix discount rounding",
      status: taskStatus[phase],
      icon: <ClaudeLogo />,
      meta: `air/fix-discount-rounding · +${totals.added} −${totals.removed}`,
    },
    ...otherTasks,
  ];
  return (
    <aside
      aria-label="Tasks"
      className="flex w-[300px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="grid gap-1 px-pad pt-3 pb-2">
        <h2 className="text-base font-semibold">Tasks</h2>
        <Button
          variant="ghost"
          render={<ScreenLink to="/new-task" />}
          className="-ml-2 justify-start gap-2 px-2"
        >
          <PlusIcon />
          New Task
        </Button>
      </header>
      <div className="mx-pad border-t border-separator" />
      <div className="flex items-center gap-1 px-pad pt-2">
        <Button variant="ghost" className="-ml-2 min-w-0 gap-1 px-2">
          All Tasks
          <ChevronDownIcon className="size-3.5 text-muted" />
        </Button>
        <Toolbar aria-label="Task list" className="ml-auto -mr-1.5">
          <Tooltip content="Search tasks">
            <ToolbarButton aria-label="Search tasks">
              <SearchIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Filter">
            <ToolbarButton aria-label="Filter">
              <FilterIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </div>
      <p className="flex h-row items-center gap-1 px-pad pt-2 text-xs text-muted">
        acme/shop-api
        <ChevronDownIcon className="size-3" />
      </p>
      <TaskList
        aria-label="acme/shop-api tasks"
        tasks={tasks}
        value={selected}
        onValueChange={setSelected}
        className="min-h-0 overflow-auto px-1.5 pb-2"
      />
    </aside>
  );
}

// ---------- Middle: task header and chat ----------

/** The chat panel's top line: where the task runs, its status and title, Create PR. */
function TaskHeader({ phase }: { phase: Phase }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-separator pr-1.5 pl-pad text-sm">
      <span className="text-muted">shop-api</span>
      <span className="flex min-w-0 items-center gap-1 text-muted">
        <BranchIcon className="shrink-0" />
        <span className="truncate">air/fix-discount-rounding</span>
      </span>
      <span aria-hidden="true" className="text-muted">
        /
      </span>
      <span className="flex min-w-0 items-center gap-1.5">
        {phase === "done" ? (
          <>
            <CheckIcon className="shrink-0 text-success" />
            <span className="sr-only">Done:</span>
          </>
        ) : (
          <Spinner className="text-fg" />
        )}
        <h2 className="truncate font-medium">Fix discount rounding</h2>
      </span>
      <Tooltip content="Runs in the cloud">
        <span className="flex text-muted">
          <CloudIcon />
          <span className="sr-only">Cloud task</span>
        </span>
      </Tooltip>
      <Button className="ml-auto gap-1.5 h-7 min-w-0 px-2.5">
        <PullRequestIcon />
        Create PR
      </Button>
    </header>
  );
}

function PickerButton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <MenuTrigger
      render={
        <Button variant="ghost" aria-label={label} className="min-w-0 gap-1 px-1.5 text-muted" />
      }
    >
      {children}
      <ChevronDownIcon className="size-3" />
    </MenuTrigger>
  );
}

function SessionControls() {
  const [model, setModel] = useState("Opus 5.5");
  const [mode, setMode] = useState("Ask Permission");
  return (
    <>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-separator" />
      <Menu>
        <PickerButton label={`Agent: Claude Agent, model: ${model}`}>
          <ClaudeLogo className="size-3.5" />
          Claude Agent
          <span className="text-disabled">{model}</span>
        </PickerButton>
        <MenuContent>
          {["Opus 5.5", "Sonnet 5", "Haiku 5"].map((m) => (
            <MenuItem key={m} value={m} selected={m === model} onSelect={() => setModel(m)}>
              {m}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <Menu>
        <PickerButton label={`Permission mode: ${mode}`}>{mode}</PickerButton>
        <MenuContent>
          {["Plan", "Ask Permission", "Auto-Edit", "Full Access"].map((m) => (
            <MenuItem key={m} value={m} selected={m === mode} onSelect={() => setMode(m)}>
              {m}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </>
  );
}

/** How full the agent's context is: a small ring, the numbers in a tooltip. */
function ContextRing({ used }: { used: number }) {
  const r = 6;
  const length = 2 * Math.PI * r;
  return (
    <Tooltip content={`Context: ${used}% used`}>
      <span className="grid size-control place-items-center text-muted">
        <span className="sr-only">Context {used}% used</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r={r} fill="none" stroke="var(--separator)" strokeWidth="1.5" />
          <circle
            cx="8"
            cy="8"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray={`${(length * used) / 100} ${length}`}
            transform="rotate(-90 8 8)"
          />
        </svg>
      </span>
    </Tooltip>
  );
}

function Chat({ phase, onPhase }: { phase: Phase; onPhase: (phase: Phase) => void }) {
  const [followUps, setFollowUps] = useState<string[]>([]);
  const scroller = useRef<HTMLDivElement>(null);

  // Like a live chat, the view follows the newest message: a short glide, so the reader
  // keeps their place, and a jump when motion is reduced or on first paint.
  const painted = useRef(false);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const to = el.scrollHeight - el.clientHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!painted.current || reduced) {
      painted.current = true;
      el.scrollTop = to;
      return;
    }
    const from = el.scrollTop;
    const start = performance.now();
    let frame = requestAnimationFrame(function glide(now) {
      const t = Math.min(1, (now - start) / 520);
      el.scrollTop = from + (to - from) * (1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(glide);
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, followUps.length]);

  // The allowed command runs for a moment, then the turn ends.
  useEffect(() => {
    if (phase !== "running") return;
    const t = setTimeout(() => onPhase("done"), 1400);
    return () => clearTimeout(t);
  }, [phase, onPhase]);

  const finished = phase !== "waiting" && phase !== "running";

  return (
    <section
      aria-label="Chat"
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <TaskHeader phase={phase} />
      <div ref={scroller} className="min-h-0 flex-1 overflow-auto">
        <ol aria-label="Messages" className="mx-auto grid max-w-[680px] gap-4 px-6 pt-5 pb-4">
          <li className="flex justify-end">
            <PromptMessage triggers={triggers} className="max-w-[80%]">
              {
                "Discounts at checkout are off by a cent for some prices. Fix the rounding in @Discount.kt, add tests, and run detekt before you finish."
              }
            </PromptMessage>
          </li>

          <li className="grid gap-3 text-sm leading-relaxed">
            <Processed
              steps={
                <>
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Read Discount.kt"
                    time="0.1 s"
                  />
                  <TimelineItem
                    status="complete"
                    icon={<SearchIcon />}
                    title={
                      <>
                        Searched <C>Discount(</C> in src
                      </>
                    }
                    time="0.3 s"
                  >
                    7 matches in 4 files
                  </TimelineItem>
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Read CheckoutService.kt"
                    time="0.1 s"
                  />
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Read CartServiceTest.kt"
                    time="0.1 s"
                  />
                </>
              }
            />
            <p className="text-pretty">
              <C>Discount.apply</C> divides with no scale, so <C>99.99</C> at 10% keeps four
              decimals and <C>CheckoutService</C> rounds it a second time. I'll round once, half up
              to cents, the same way checkout already does:
            </p>
            <CodeBlock
              language="kotlin"
              title="Discount.kt"
              code={`val cut = price
    .multiply(BigDecimal(percent))
    .divide(BigDecimal(100), 2, RoundingMode.HALF_UP)`}
            />
            <Plan phase={phase} />
          </li>

          <li className="grid gap-3 text-sm leading-relaxed">
            <Processed
              steps={
                <>
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Edited Discount.kt"
                    time="0.4 s"
                  />
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Created DiscountTest.kt"
                    time="0.2 s"
                  />
                  <TimelineItem
                    status="complete"
                    icon={<FileIcon />}
                    title="Edited build.gradle.kts"
                    time="0.1 s"
                  />
                </>
              }
            >
              <ul aria-label="Edited files" className="grid gap-0.5">
                {changedFiles.map((f) => (
                  <EditedFile key={f.path} path={f.path} />
                ))}
              </ul>
            </Processed>
            <RanCommand
              command={`./gradlew test --tests "shop.cart.*"`}
              lines={testRun}
              time="14 s"
              defaultOpen
            />
            <p className="text-pretty">
              The cart tests pass. <C>kotlin("test-junit5")</C> replaces <C>kotlin("test")</C> so
              Gradle finds the new JUnit 5 tests. Now detekt.
            </p>
          </li>

          <li className="grid gap-3 text-sm leading-relaxed">
            <PermissionRequest
              agent="Claude Agent"
              agentIcon={<ClaudeLogo />}
              title="run a command"
              detail="./gradlew detekt"
              where="Cloud environment · shop-api · air/fix-discount-rounding"
              alwaysScope="Gradle tasks in this task"
              onDecision={(d) => onPhase(d === "deny" ? "stopped" : "running")}
            />
            {finished && phase !== "stopped" ? (
              <>
                <RanCommand command="./gradlew detekt" lines={detektRun} time="9 s" />
                <p className="text-pretty">
                  Done. <C>Discount</C> now rounds half up to cents once, a 0% discount has no
                  label, and <C>DiscountTest</C> covers both. Tests and detekt pass.
                </p>
                <div className="grid gap-2">
                  <span className="justify-self-start rounded-md border border-separator px-1.5 py-0.5">
                    <Counts {...totals} />
                  </span>
                  <section
                    aria-label="Changed since last turn"
                    className="grid gap-1 rounded-lg border border-separator bg-card p-3"
                  >
                    <p className="flex items-baseline gap-1 text-sm">
                      {changedFiles.length} files changed
                      <span className="text-muted">· Since last turn</span>
                      <ScreenLink
                        to="/code-review"
                        className={cn("ml-auto rounded-sm text-link hover:underline", focusRing)}
                      >
                        Review Code
                      </ScreenLink>
                    </p>
                    <ul className="grid gap-0.5">
                      {changedFiles.map((f) => (
                        <li key={f.path} className="flex h-row items-center gap-2 text-sm">
                          <FileIcon className="text-link" />
                          <span className="text-muted">{nameOf(f.path)}</span>
                          <Counts added={f.added} removed={f.removed} />
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </>
            ) : null}
          </li>

          {followUps.map((text, i) => (
            <li key={`${i}:${text}`} className="flex justify-end">
              <PromptMessage triggers={triggers} className="max-w-[80%]">
                {text}
              </PromptMessage>
            </li>
          ))}
        </ol>
      </div>
      <div className="mx-auto grid w-full max-w-[680px] gap-1.5 px-6 pb-4">
        <AgentStatus phase={phase} />
        <PromptInput
          aria-label="Follow-up"
          placeholder="Follow-up on this task, @ for mentions, / for commands"
          triggers={triggers}
          running={phase === "thinking" || phase === "running"}
          onStop={() => onPhase("stopped")}
          onSubmit={(text) => {
            setFollowUps((list) => [...list, text]);
            onPhase("thinking");
          }}
          start={<SessionControls />}
          end={<ContextRing used={38} />}
        />
      </div>
    </section>
  );
}

// ---------- Right: tools ----------

type ToolName = "files" | "search" | "changes" | "comments" | "history" | "terminal";

const toolList: SideTool<ToolName>[] = [
  { value: "files", label: "Files", icon: <FolderIcon /> },
  { value: "search", label: "Search", icon: <SearchIcon /> },
  { value: "changes", label: "Changes", icon: <DiffIcon /> },
  { value: "comments", label: "Comments", icon: <CommentIcon /> },
  { value: "history", label: "History", icon: <CommitIcon /> },
  { value: "terminal", label: "Terminal", icon: <TerminalIcon /> },
];

const commits = [
  { title: "Round discounts half up to cents", meta: "Claude Agent · 2 min ago" },
  { title: "Add DiscountTest", meta: "Claude Agent · 3 min ago" },
  { title: "Merge pull request #212 from acme/orders-page", meta: "Jonas Lindqvist · Nov 28" },
];

function ChangesTool() {
  const [file, setFile] = useState(DISCOUNT);
  const [mode, setMode] = useState<"unified" | "split">("unified");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-pad pb-2">
        <span className="text-sm">{changedFiles.length} files changed</span>
        <Counts {...totals} />
        <SegmentedControl
          aria-label="Diff view"
          value={mode}
          onValueChange={(v) => setMode(v as "unified" | "split")}
          options={[
            { value: "unified", label: "Unified" },
            { value: "split", label: "Side-by-side" },
          ]}
          className="ml-auto"
        />
      </div>
      <ChangesList
        aria-label="Changed files"
        files={changedFiles}
        value={file}
        onValueChange={setFile}
        className="px-1.5"
      />
      <div className="mt-2 min-h-0 flex-1 overflow-auto border-t border-separator">
        <DiffView
          key={file}
          path={file}
          hunks={diffs[file] ?? []}
          mode={mode}
          language={diffLanguage(file)}
          defaultNotes={
            file === DISCOUNT
              ? [
                  {
                    id: "half-even",
                    line: "new:21",
                    body: "Checkout uses HALF_EVEN. Should we match it?",
                    meta: "Mira Holm · Line 21 · 5 min ago",
                  },
                ]
              : []
          }
          className="rounded-none border-0"
        />
      </div>
    </div>
  );
}

function ToolPanel({ tool, width }: { tool: ToolName; width: PanelWidth }) {
  const label = toolList.find((t) => t.value === tool)?.label ?? "";
  return (
    <section
      aria-label={label}
      className={cn(
        "flex w-[420px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel",
        width.expanded && "w-auto min-w-0 flex-1",
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-pad">
        <h2 className="text-sm font-semibold">{label}</h2>
        <Toolbar aria-label={`${label} actions`} className="ml-auto">
          <ExpandButton {...width} />
          <Tooltip content="More">
            <ToolbarButton aria-label="More">
              <MoreIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </header>
      {tool === "changes" ? <ChangesTool /> : null}
      {tool === "files" ? (
        <Tree
          aria-label="Project files"
          items={projectFiles}
          defaultExpanded={["src", "src/cart"]}
          className="min-h-0 overflow-auto px-1.5"
        />
      ) : null}
      {tool === "search" ? (
        <div className="grid gap-2 px-pad">
          <Input aria-label="Search in project" placeholder="Search in project" />
          <p className="text-xs text-muted">Type to search the task's files.</p>
        </div>
      ) : null}
      {tool === "comments" ? (
        <p className="px-pad text-sm text-muted">
          Comments you add in a diff collect here until you send them to the agent.
        </p>
      ) : null}
      {tool === "history" ? (
        <ul aria-label="Commits" className="grid gap-px px-1.5">
          {commits.map((c) => (
            <li key={c.title} className="grid rounded-md px-2.5 py-1.5 hover:bg-hover">
              <span className="truncate text-sm">{c.title}</span>
              <span className="text-xs text-muted">{c.meta}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {tool === "terminal" ? (
        <div className="flex min-h-0 flex-1 px-1.5 pb-1.5">
          <Terminal
            aria-label="Terminal output"
            lines={[...testRun, "", ...detektRun]}
            prompt="/workspaces/shop-api (air/fix-discount-rounding) $"
            className="h-full flex-1 border-0"
          />
        </div>
      ) : null}
    </section>
  );
}

// ---------- Screen ----------

function ChatPage() {
  const [phase, setPhase] = useState<Phase>("waiting");
  const [tools, setTools] = useState(true);
  const [expanded, setExpanded] = useState(false);
  // A panel that closes comes back at its own width.
  const showTools = (shown: boolean) => {
    setTools(shown);
    if (!shown) setExpanded(false);
  };
  const wide = tools && expanded;
  const [tool, setTool] = useState<ToolName>("changes");
  return (
    <ScreenPage title="Agent chat screen" testId="chat-screen">
      <AirRail active="tasks" />
      {/* Kept mounted while the tools fill the window, so the chat keeps its follow-ups. */}
      <div className={wide ? "hidden" : "contents"}>
        <TasksSidebar phase={phase} />
        <Chat phase={phase} onPhase={setPhase} />
      </div>
      {tools ? <ToolPanel tool={tool} width={{ expanded, onExpandedChange: setExpanded }} /> : null}
      <SideToolbar
        panel={{ label: "Tools panel", shown: tools, onShownChange: showTools }}
        tools={toolList}
        open={tools ? tool : null}
        onToggle={(t) => {
          if (tools && t === tool) showTools(false);
          else {
            setTool(t);
            showTools(true);
          }
        }}
      />
    </ScreenPage>
  );
}
