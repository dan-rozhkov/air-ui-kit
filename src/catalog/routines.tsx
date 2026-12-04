import type { ReactNode } from "react";
import { type AgentName, AgentMark } from "@/catalog/agents";
import { currentUser } from "@/catalog/air-shell";
import { Avatar } from "@/ui/avatar";
import type { ChipOptionGroup } from "@/ui/chip-picker";
import {
  BellIcon,
  BoltIcon,
  ClockIcon,
  CommentIcon,
  DocumentIcon,
  PencilIcon,
  SplitIcon,
} from "@/ui/icons";
import type { WorkStatus } from "@/ui/status-icon";

// Routines on shop-api: work an agent repeats on a signal or a schedule. The names are
// made up; the agents are the kit's coding agents.

export type RoutineState = "on" | "paused" | "draft";

/** Who a step runs as: an agent or a person. The value of a ChipPicker option. */
export type Runner = AgentName | "Lena Vogt" | "Mira Holm" | "Tomas Berg";

export function runnerIcon(runner: Runner): ReactNode {
  return runner in { Claude: 1, Codex: 1, Junie: 1, Gemini: 1 } ? (
    <AgentMark name={runner as AgentName} className="size-4 [&_svg]:size-2.5" />
  ) : (
    <Avatar name={runner} size="sm" className="size-4 text-[7px]" />
  );
}

/** Everyone a step can run as, for the agent picker. */
export const runnerGroups: ChipOptionGroup[] = [
  {
    label: "Agents",
    options: (["Claude", "Codex", "Junie", "Gemini"] as const).map((name) => ({
      value: name,
      label: name,
      icon: runnerIcon(name),
    })),
  },
  {
    label: "People",
    options: ([currentUser, "Mira Holm", "Tomas Berg"] as const).map((name) => ({
      value: name,
      label: name === currentUser ? `${name} (you)` : name,
      icon: runnerIcon(name),
    })),
  },
];

export type RoutineStep =
  | { id: string; kind: "trigger"; app: string; event: string }
  | { id: string; kind: "schedule"; when: string }
  | { id: string; kind: "read"; title: string; doc: string }
  | { id: string; kind: "act"; title: string; runner: Runner }
  | {
      id: string;
      kind: "choose";
      title: string;
      runner: Runner;
      outcomes: { outcome: string; action: string; runner: Runner }[];
    }
  | { id: string; kind: "notify"; person: Runner }
  | { id: string; kind: "post"; channel: string };

export const stepIcons: Record<RoutineStep["kind"], ReactNode> = {
  trigger: <BoltIcon />,
  schedule: <ClockIcon />,
  read: <DocumentIcon />,
  act: <PencilIcon />,
  choose: <SplitIcon />,
  notify: <BellIcon />,
  post: <CommentIcon />,
};

export type Routine = {
  id: string;
  name: string;
  description: string;
  /** What starts it, in a few words, for the list. */
  starts: string;
  state: RoutineState;
  owner: string;
  edited: string;
  runsAs: Runner;
  totalRuns: number;
  averageTime: string;
  credits: number;
  steps: RoutineStep[];
};

export const routines: Routine[] = [
  {
    id: "triage",
    name: "Issue triage",
    description: "Triages new shop-api issues with the runbook and tells Mira what it found.",
    starts: "New GitHub issue",
    state: "on",
    owner: currentUser,
    edited: "Edited 2h ago",
    runsAs: "Claude",
    totalRuns: 130,
    averageTime: "3m 40s",
    credits: 14,
    steps: [
      { id: "t", kind: "trigger", app: "GitHub", event: "is opened" },
      { id: "r", kind: "read", title: "Read a document", doc: "Triage runbook" },
      {
        id: "c",
        kind: "choose",
        title: "Review and choose one outcome",
        runner: "Claude",
        outcomes: [
          { outcome: "Clear fix", action: "Draft a PR", runner: "Junie" },
          { outcome: "Needs a deeper look", action: "Reproduce and report", runner: "Codex" },
          { outcome: "Not a bug", action: "Answer and close", runner: "Claude" },
        ],
      },
      { id: "n", kind: "notify", person: "Mira Holm" },
    ],
  },
  {
    id: "sweep",
    name: "Daily bug sweep",
    description:
      "Reads #shop-api-bugs each weekday morning, fixes what it can and posts a summary.",
    starts: "Weekdays at 9:00 AM",
    state: "on",
    owner: currentUser,
    edited: "Edited yesterday",
    runsAs: "Claude",
    totalRuns: 18,
    averageTime: "6m 05s",
    credits: 22,
    steps: [
      { id: "s", kind: "schedule", when: "Every weekday at 9:00 AM CET" },
      { id: "a", kind: "act", title: "Fix what it can", runner: "Claude" },
      {
        id: "c",
        kind: "choose",
        title: "Review and choose one outcome",
        runner: "Claude",
        outcomes: [
          { outcome: "Fixed", action: "Open a PR", runner: "Claude" },
          { outcome: "Needs a person", action: "Ask in the thread", runner: "Claude" },
        ],
      },
      { id: "p", kind: "post", channel: "#shop-api-bugs" },
    ],
  },
  {
    id: "deps",
    name: "Dependency bumps",
    description: "Bumps patch versions in build.gradle.kts and opens one PR if the tests pass.",
    starts: "Mondays at 8:00 AM",
    state: "on",
    owner: "Mira Holm",
    edited: "Edited Nov 24",
    runsAs: "Junie",
    totalRuns: 41,
    averageTime: "9m 12s",
    credits: 30,
    steps: [
      { id: "s", kind: "schedule", when: "Every Monday at 8:00 AM CET" },
      { id: "a", kind: "act", title: "Bump patch versions and run the tests", runner: "Junie" },
      { id: "n", kind: "notify", person: "Mira Holm" },
    ],
  },
  {
    id: "flaky",
    name: "Flaky test watch",
    description:
      "When CI fails on main, reruns the job and files the test if it passes the second time.",
    starts: "CI fails on main",
    state: "paused",
    owner: "Tomas Berg",
    edited: "Edited Nov 18",
    runsAs: "Codex",
    totalRuns: 64,
    averageTime: "2m 51s",
    credits: 9,
    steps: [
      { id: "t", kind: "trigger", app: "CI", event: "fails on main" },
      { id: "a", kind: "act", title: "Rerun the failed job", runner: "Codex" },
      { id: "n", kind: "notify", person: "Tomas Berg" },
    ],
  },
  {
    id: "notes",
    name: "Release notes",
    description: "Writes the release notes from merged PRs when a version tag is pushed.",
    starts: "A tag is pushed",
    state: "on",
    owner: currentUser,
    edited: "Edited Nov 10",
    runsAs: "Gemini",
    totalRuns: 7,
    averageTime: "1m 58s",
    credits: 6,
    steps: [
      { id: "t", kind: "trigger", app: "GitHub", event: "tag is pushed" },
      { id: "a", kind: "act", title: "Write notes from merged PRs", runner: "Gemini" },
      { id: "p", kind: "post", channel: "#releases" },
    ],
  },
  {
    id: "draft",
    name: "Stale branch cleanup",
    description: "Lists branches with no commits for 30 days and asks before deleting them.",
    starts: "Fridays at 5:00 PM",
    state: "draft",
    owner: currentUser,
    edited: "Edited 5 min ago",
    runsAs: "Codex",
    totalRuns: 0,
    averageTime: "—",
    credits: 4,
    steps: [
      { id: "s", kind: "schedule", when: "Every Friday at 5:00 PM CET" },
      { id: "a", kind: "act", title: "List branches idle for 30 days", runner: "Codex" },
      { id: "n", kind: "notify", person: currentUser },
    ],
  },
];

export type RunOutcome = "running" | "completed" | "waiting" | "stopped";

export const runOutcome: Record<RunOutcome, { label: string; status: WorkStatus }> = {
  running: { label: "Running", status: "progress" },
  completed: { label: "Completed", status: "done" },
  waiting: { label: "Waiting for you", status: "needs" },
  stopped: { label: "Stopped", status: "snoozed" },
};

export type Run = { id: string; title: string; source: string; outcome: RunOutcome; when: string };

/** The latest runs of Issue triage, newest first. */
export const triageRuns: Run[] = [
  { id: "r1", title: "Cart total off by a cent", source: "#341", outcome: "running", when: "now" },
  { id: "r2", title: "CSV export drops rows", source: "#340", outcome: "completed", when: "18m" },
  { id: "r3", title: "Checkout hangs on Safari", source: "#339", outcome: "completed", when: "1h" },
  { id: "r4", title: "Coupon applies twice", source: "#338", outcome: "completed", when: "2h" },
  { id: "r5", title: "Refund rounding question", source: "#337", outcome: "waiting", when: "3h" },
  { id: "r6", title: "Broken link in API docs", source: "#336", outcome: "completed", when: "5h" },
  { id: "r7", title: "Orders page 0 returns 500", source: "#335", outcome: "stopped", when: "6h" },
  { id: "r8", title: "Upload fails over 2 GB", source: "#334", outcome: "completed", when: "8h" },
  { id: "r9", title: "Search ignores accents", source: "#333", outcome: "completed", when: "9h" },
  {
    id: "r10",
    title: "Tax line missing on invoice",
    source: "#332",
    outcome: "completed",
    when: "11h",
  },
  { id: "r11", title: "Wishlist count is stale", source: "#331", outcome: "completed", when: "1d" },
  {
    id: "r12",
    title: "Gift card balance shows NaN",
    source: "#330",
    outcome: "completed",
    when: "1d",
  },
  { id: "r13", title: "Duplicate order emails", source: "#329", outcome: "stopped", when: "1d" },
  {
    id: "r14",
    title: "Sort by price is reversed",
    source: "#328",
    outcome: "completed",
    when: "2d",
  },
];
