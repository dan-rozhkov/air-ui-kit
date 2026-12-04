import { type AgentName, AgentMark } from "@/catalog/agents";
import { currentUser } from "@/catalog/air-shell";
import { Avatar } from "@/ui/avatar";
import type { GanttStep } from "@/ui/gantt";

// Today's steps across shop-api, for the timeline and overview screens. `after` names the
// steps each one waits for.

export const t = (h: number, m: number) => h * 60 + m;

export type Owner = { agent: AgentName } | { person: string };

export type Step = Omit<GanttStep, "owner"> & { owner: Owner; task: string };

export const rounding = "Fix discount rounding";

export const steps: Step[] = [
  {
    id: "read",
    title: "Read the cart tests",
    status: "done",
    start: t(12, 0),
    end: t(13, 0),
    owner: { agent: "Claude" },
    task: rounding,
  },
  {
    id: "repro",
    title: "Reproduce the cent-off total",
    status: "done",
    start: t(13, 0),
    end: t(13, 50),
    owner: { agent: "Claude" },
    task: rounding,
    after: ["read"],
  },
  {
    id: "patch",
    title: "Patch the rounding in Discount.kt",
    status: "done",
    start: t(13, 50),
    end: t(15, 5),
    owner: { agent: "Claude" },
    task: rounding,
    after: ["repro"],
  },
  {
    id: "rule",
    title: "Pick a rounding rule for refunds",
    status: "needs",
    start: t(14, 30),
    end: t(16, 20),
    owner: { person: currentUser },
    task: rounding,
    after: ["repro"],
  },
  {
    id: "suite",
    title: "Run the checkout test suite",
    status: "progress",
    start: t(15, 5),
    end: t(16, 30),
    owner: { agent: "Codex" },
    task: rounding,
    after: ["patch"],
  },
  {
    id: "pr",
    title: "Review PR #318, the rounding fix",
    status: "review",
    start: t(16, 30),
    end: t(17, 40),
    owner: { person: "Mira Holm" },
    task: rounding,
    after: ["suite", "rule"],
  },
  {
    id: "ktor",
    title: "Update the Ktor client to 3.2",
    status: "queued",
    start: t(16, 10),
    end: t(17, 50),
    owner: { agent: "Junie" },
    task: "Upgrade Ktor to 3.2",
  },
];

/** Steps of the other tasks in shop-api today, for the full timeline under the rounding fix. */
export const otherSteps: Step[] = [
  {
    id: "emails",
    title: "Draft the order delay emails",
    status: "done",
    start: t(12, 10),
    end: t(13, 30),
    owner: { agent: "Claude" },
    task: "Email buyers when an order is delayed",
  },
  {
    id: "copy",
    title: "Check the delay email copy",
    status: "needs",
    start: t(13, 30),
    end: t(15, 40),
    owner: { person: currentUser },
    task: "Email buyers when an order is delayed",
    after: ["emails"],
  },
  {
    id: "docs",
    title: "Document the cart API",
    status: "review",
    start: t(12, 40),
    end: t(14, 50),
    owner: { agent: "Gemini" },
    task: "Document the cart API",
  },
  {
    id: "flaky",
    title: "Find the flaky OrderTest",
    status: "progress",
    start: t(13, 20),
    end: t(16, 40),
    owner: { agent: "Codex" },
    task: "Find the flaky OrderTest",
  },
  {
    id: "docker",
    title: "Let Codex run npm ci in Docker",
    status: "needs",
    start: t(14, 50),
    end: t(16, 0),
    owner: { person: currentUser },
    task: "Upgrade Ktor to 3.2",
  },
  {
    id: "keys",
    title: "Rotate the payments API keys",
    status: "queued",
    start: t(16, 20),
    end: t(17, 40),
    owner: { agent: "Junie" },
    task: "Rotate the payments API keys",
  },
];

export const NOW = t(15, 10);

export function OwnerMark({ owner, size = "sm" }: { owner: Owner; size?: "sm" | "md" }) {
  if ("agent" in owner) return <AgentMark name={owner.agent} />;
  return <Avatar name={owner.person} size={size} />;
}

export function ownerName(owner: Owner) {
  if ("agent" in owner) return owner.agent;
  return owner.person === currentUser ? "You" : owner.person;
}

// The rounding fix as a plan: each step waits for the ones in `after`. Short titles, so
// they fit bars that keep to their time.
export const plan: Step[] = [
  {
    id: "read",
    title: "Read the tests",
    status: "done",
    start: t(12, 0),
    end: t(13, 30),
    owner: { agent: "Claude" },
    task: rounding,
  },
  {
    id: "repro",
    title: "Reproduce",
    status: "done",
    start: t(13, 30),
    end: t(14, 40),
    owner: { agent: "Claude" },
    task: rounding,
    after: ["read"],
  },
  {
    id: "rule",
    title: "Refund rule",
    status: "needs",
    start: t(14, 40),
    end: t(15, 55),
    owner: { person: currentUser },
    task: rounding,
    after: ["repro"],
  },
  {
    id: "patch",
    title: "Patch Discount.kt",
    status: "progress",
    start: t(14, 50),
    end: t(16, 20),
    owner: { agent: "Claude" },
    task: rounding,
    after: ["repro"],
  },
  {
    id: "suite",
    title: "Run tests",
    status: "queued",
    start: t(16, 20),
    end: t(17, 30),
    owner: { agent: "Codex" },
    task: rounding,
    after: ["rule", "patch"],
  },
  {
    id: "pr",
    title: "Review PR #318",
    status: "todo",
    start: t(17, 30),
    end: t(18, 50),
    owner: { person: "Mira Holm" },
    task: rounding,
    after: ["suite"],
  },
];
