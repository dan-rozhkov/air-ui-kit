import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  BarChartIcon,
  BellIcon,
  CheckIcon,
  CloudIcon,
  CommentIcon,
  DocumentIcon,
  EyeIcon,
  FlaskIcon,
  ShieldIcon,
  SparkleIcon,
  TerminalIcon,
  WarningIcon,
} from "@/ui/icons";
import type { WorkflowGateTone } from "@/ui/workflow-canvas";

// Air Teams workflows in the Engineering factory: the steps a team of workers runs for
// shop-api, from an incident to a rollout. The workers are roles, not people or agents.

export type WorkerName =
  | "On-call"
  | "Coder"
  | "Tester"
  | "Security"
  | "Deployer"
  | "Analyst"
  | "Reviewer"
  | "Writer";

/** Each worker's mark, from the kit's icon set. */
export const workers: Record<WorkerName, ComponentType<SVGProps<SVGSVGElement>>> = {
  "On-call": BellIcon,
  Coder: TerminalIcon,
  Tester: FlaskIcon,
  Security: ShieldIcon,
  Deployer: CloudIcon,
  Analyst: BarChartIcon,
  Reviewer: CommentIcon,
  Writer: DocumentIcon,
};

export const workerNames = Object.keys(workers) as WorkerName[];

/** A worker's mark in the muted text colour; a Chip sizes it like its other icons. */
export function WorkerIcon({ name }: { name: WorkerName }) {
  const Icon = workers[name];
  return <Icon className="text-muted" />;
}

export type GateKind = "none" | "judgment" | "approval" | "ci" | "check";

/** What has to hold before the workflow moves on from a step. */
export const gates: Record<
  Exclude<GateKind, "none">,
  { label: string; icon: ReactNode; tone: WorkflowGateTone }
> = {
  judgment: { label: "Judgment", icon: <SparkleIcon />, tone: "info" },
  approval: { label: "User approval", icon: <WarningIcon />, tone: "warning" },
  ci: { label: "CI green", icon: <CheckIcon />, tone: "success" },
  check: { label: "Review check", icon: <EyeIcon />, tone: "info" },
};

export type WorkflowStep = {
  id: string;
  title: string;
  lane: number;
  row: number;
  owner: WorkerName;
  instructions: string;
  skills: string[];
  knowledge: string[];
  gate: GateKind;
  /** The earlier step the work goes back to when this one fails. */
  returnTo: string | null;
  /** Route by condition: the step only routes, and this decides which way. */
  decidedBy?: "auto" | "lead" | "person";
  /** A decision: the outcomes and the step each one leads to. */
  branches?: { id: string; label: string; to: string }[];
  /** The steps that follow, unless the step is a decision. */
  next: string[];
};

export type ChatLine = { from: "you" | "air"; text: string };

export type Workflow = { id: string; name: string; steps: WorkflowStep[]; chat: ChatLine[] };

export const skillOptions = [
  "incident-triage",
  "regression-tests",
  "kotlin-style",
  "payments-audit",
  "canary-rollout",
  "release-notes",
  "openapi-diff",
];

export const knowledgeOptions = [
  "shop-api runbook",
  "Payments threat model",
  "API guidelines",
  "Release checklist",
  "Incident playbook",
];

const step = (
  s: Partial<WorkflowStep> & Pick<WorkflowStep, "id" | "title" | "lane" | "row" | "owner">,
): WorkflowStep => ({
  instructions: "",
  skills: [],
  knowledge: [],
  gate: "none",
  returnTo: null,
  next: [],
  ...s,
});

const hotfix: Workflow = {
  id: "hotfix",
  name: "Hotfix",
  steps: [
    step({
      id: "triage",
      title: "Triage the incident",
      lane: 0.5,
      row: 0,
      owner: "On-call",
      instructions:
        "Read the alert and the last hour of shop-api logs, find the endpoint that fails and how many orders it blocks.",
      skills: ["incident-triage"],
      knowledge: ["Incident playbook"],
      next: ["test"],
    }),
    step({
      id: "test",
      title: "Write a failing test",
      lane: 0.5,
      row: 1,
      owner: "Tester",
      instructions: "Reproduce the failure in a test that fails on main for the same reason.",
      skills: ["regression-tests"],
      gate: "judgment",
      next: ["patch"],
    }),
    step({
      id: "patch",
      title: "Patch",
      lane: 0.5,
      row: 2,
      owner: "Coder",
      instructions:
        "Make the smallest change that makes the failing test pass. Leave refactoring for a follow-up.",
      skills: ["kotlin-style"],
      gate: "ci",
      next: ["payments"],
    }),
    step({
      id: "payments",
      title: "Touches payments?",
      lane: 0.5,
      row: 3,
      owner: "Security",
      instructions:
        "Check the diff for files under payments/ or calls to the PSP client. With any, the patch goes to Security review.",
      skills: ["payments-audit"],
      decidedBy: "auto",
      branches: [
        { id: "yes", label: "Payments", to: "security" },
        { id: "otherwise", label: "Otherwise", to: "canary" },
      ],
    }),
    step({
      id: "security",
      title: "Security review",
      lane: 0,
      row: 4,
      owner: "Security",
      instructions: "Review the patch against the payments threat model before it ships.",
      knowledge: ["Payments threat model"],
      gate: "approval",
      next: ["canary"],
    }),
    step({
      id: "canary",
      title: "Canary deploy",
      lane: 1,
      row: 4,
      owner: "Deployer",
      instructions: "Ship the patch to 5% of traffic in eu-west and hold it there for 20 minutes.",
      skills: ["canary-rollout"],
      knowledge: ["Release checklist"],
      gate: "check",
      next: ["watch"],
    }),
    step({
      id: "watch",
      title: "Watch the error rate",
      lane: 1,
      row: 5,
      owner: "Analyst",
      instructions:
        "Compare the canary's 5xx rate with the rest of the fleet. Roll out to everyone when it stays flat.",
      gate: "judgment",
      returnTo: "patch",
    }),
  ],
  chat: [
    {
      from: "you",
      text: "Ship urgent fixes fast, but anything near payments needs a security look.",
    },
    {
      from: "air",
      text: "Set up 7 steps. “Touches payments?” sends those patches to “Security review”; the rest go straight to “Canary deploy”.",
    },
    { from: "you", text: "What if errors go up after the canary?" },
    {
      from: "air",
      text: "“Watch the error rate” sends the work back to “Patch”, and Coder fixes it before the rollout goes on.",
    },
  ],
};

const apiChange: Workflow = {
  id: "api-change",
  name: "API change",
  steps: [
    step({
      id: "proposal",
      title: "Draft the proposal",
      lane: 0,
      row: 0,
      owner: "Writer",
      instructions:
        "Describe the new endpoint shape, who calls the old one and how long both live.",
      knowledge: ["API guidelines"],
      gate: "approval",
      next: ["contract"],
    }),
    step({
      id: "contract",
      title: "Contract tests",
      lane: 0,
      row: 1,
      owner: "Tester",
      instructions: "Write contract tests for both versions from the OpenAPI spec.",
      skills: ["openapi-diff"],
      gate: "ci",
      next: ["clients"],
    }),
    step({
      id: "clients",
      title: "Update the clients",
      lane: 0,
      row: 2,
      owner: "Coder",
      instructions: "Move the web and mobile clients to the new endpoint behind a flag.",
      gate: "check",
      returnTo: "contract",
      next: ["announce"],
    }),
    step({
      id: "announce",
      title: "Announce the change",
      lane: 0,
      row: 3,
      owner: "Writer",
      instructions: "Post the change and the sunset date in #shop-api and the changelog.",
      skills: ["release-notes"],
    }),
  ],
  chat: [
    { from: "you", text: "Who signs off a breaking change?" },
    {
      from: "air",
      text: "The API owners. Nothing after “Draft the proposal” runs until one of them approves.",
    },
  ],
};

const release: Workflow = {
  id: "release",
  name: "Release",
  steps: [
    step({
      id: "freeze",
      title: "Freeze the branch",
      lane: 0,
      row: 0,
      owner: "Deployer",
      instructions: "Cut release/2.18 from main and stop merging features into it.",
      gate: "ci",
      next: ["notes"],
    }),
    step({
      id: "notes",
      title: "Write release notes",
      lane: 0,
      row: 1,
      owner: "Writer",
      instructions: "List what changed for customers since 2.17, from the merged PRs.",
      skills: ["release-notes"],
      next: ["ship"],
    }),
    step({
      id: "ship",
      title: "Ship",
      lane: 0,
      row: 2,
      owner: "Deployer",
      instructions: "Deploy to production in two waves and watch the error rate.",
      knowledge: ["Release checklist"],
      gate: "approval",
    }),
  ],
  chat: [
    { from: "you", text: "Who signs off the release?" },
    { from: "air", text: "You do. “Ship” waits for your approval before the first wave." },
  ],
};

const dependencies: Workflow = {
  id: "dependencies",
  name: "Dependency update",
  steps: [
    step({
      id: "scan",
      title: "Scan dependencies",
      lane: 0,
      row: 0,
      owner: "Analyst",
      instructions: "List outdated Gradle dependencies in shop-api and their changelogs.",
      next: ["bump"],
    }),
    step({
      id: "bump",
      title: "Bump and build",
      lane: 0,
      row: 1,
      owner: "Coder",
      instructions: "Bump one dependency per PR and fix what the build breaks.",
      gate: "ci",
      next: ["merge"],
    }),
    step({
      id: "merge",
      title: "Merge",
      lane: 0,
      row: 2,
      owner: "Reviewer",
      instructions: "Merge the green PRs, oldest first.",
      gate: "check",
      returnTo: "bump",
    }),
  ],
  chat: [
    { from: "you", text: "Keep it to one dependency per PR." },
    { from: "air", text: "Done. “Bump and build” opens one PR for each dependency." },
  ],
};

export const workflows: Workflow[] = [hotfix, apiChange, release, dependencies];
