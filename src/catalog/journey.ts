import type { GraphEdge, Size } from "@/catalog/journey-layout";

// A phone app's sign-up journey for the Journey review screen: its steps and decisions, the
// links between them, and the states of a step. There are no positions here; journey-layout.ts
// works them out. The screens are Linear Mobile's iOS onboarding as Mobbin recorded it; the
// screenshots are theirs.

const shots = import.meta.glob<string>("./journey/*.webp", { eager: true, import: "default" });
function shot(index: number) {
  const url = shots[`./journey/linear-${String(index).padStart(2, "0")}.webp`];
  if (!url) throw new Error(`No screenshot ${index}`);
  return url;
}

export const source = {
  app: "Linear Mobile",
  flow: "Onboarding",
  url: "https://mobbin.com/flows/628034a6-be45-450e-99d3-fb86e4571661",
};

/** Every screenshot here is 600 × 1301 pixels. */
const SIZE: Size = { width: 600, height: 1301 };

/** What a screen shows: its screenshot with a title and a caption. */
export type JourneyScreen = {
  id: string;
  title: string;
  caption: string;
  image: string;
  size: Size;
};

export type JourneyNode =
  | (JourneyScreen & { kind: "screen" })
  | { kind: "decision"; id: string; label: string }
  | { kind: "note"; id: string; title: string; steps: string[] };

export type JourneyGroup = {
  id: string;
  title: string;
  /** The step whose chip opens the group. */
  parent: string;
  /** Each state with the event that leads to it, written on its line. */
  states: (JourneyScreen & { on: string })[];
};

/** A journey as the review screen takes it: a graph with no positions in it. */
export type Journey = {
  name: string;
  nodes: JourneyNode[];
  edges: GraphEdge[];
  groups: JourneyGroup[];
};

const screen = (id: string, index: number, title: string, caption: string): JourneyScreen => ({
  id,
  title,
  caption,
  image: shot(index),
  size: SIZE,
});

const screens = {
  launch: screen("launch", 1, "Launch", "Splash while the app loads"),
  welcome: screen("welcome", 2, "Welcome", "App icon · Get started"),
  login: screen("login", 3, "Log in to Linear", "Google, email, SAML, passkey"),
  email: screen("email", 4, "Email address", "Empty field"),
  emailFilled: screen("email-filled", 5, "Email typed", "Continue with email"),
  code: screen("code", 6, "Check your email", "Login code field"),
  codeFilled: screen("code-filled", 7, "Code pasted", "Continue with login code"),
  workspace: screen("workspace", 8, "Create a workspace", "Name, URL, region"),
  workspaceFilled: screen("workspace-filled", 9, "Workspace named", "URL fills itself"),
  region: screen("region", 10, "Region menu", "United States or EU"),
  regionEu: screen("region-eu", 11, "Hosted in the EU", "Note: can't change later"),
  tour: screen("tour", 12, "Welcome to Linear", "Tour, step 1 of 7"),
  style: screen("style", 13, "Choose your style", "Light or dark"),
  commands: screen("commands", 14, "Command menu", "Two-finger tap"),
  github: screen("github", 15, "GitHub integration", "Authenticate or later"),
  invite: screen("invite", 16, "Invite co-workers", "Emails · Send invites"),
  updates: screen("updates", 17, "Subscribe to updates", "Changelog, emails, X"),
  updatesOn: screen("updates-on", 18, "Changelog on", "Toggle switched"),
  ready: screen("ready", 19, "You're good to go", "Team, GitHub, mobile"),
  firstIssues: screen("first-issues", 20, "Active issues tip", "First open · Got it"),
  issues: screen("issues", 21, "My issues", "Todo · 4 issues"),
  inbox: screen("inbox", 22, "Inbox", "Already in · No notifications"),
} satisfies Record<string, JourneyScreen>;

const step = (each: JourneyScreen): JourneyNode => ({ kind: "screen", ...each });
const on = (event: string, each: JourneyScreen) => ({ ...each, on: event });
const s = screens;

export const journey: Journey = {
  name: `${source.app} onboarding`,
  nodes: [
    {
      kind: "note",
      id: "agents",
      title: "For coding agents",
      steps: [
        "air skills add ui-journey-review",
        "Record every screen and state",
        "List the links between them",
        "Review the map, write REVIEW.md",
      ],
    },
    step(s.launch),
    step(s.welcome),
    step(s.login),
    { kind: "decision", id: "method", label: "Log-in method?" },
    step(s.email),
    step(s.code),
    { kind: "decision", id: "has-workspace", label: "Has a workspace?" },
    step(s.workspace),
    step(s.tour),
    step(s.style),
    step(s.commands),
    step(s.github),
    step(s.invite),
    step(s.updates),
    step(s.ready),
    step(s.firstIssues),
    step(s.issues),
    step(s.inbox),
  ],
  edges: [
    { from: "agents", to: "launch", label: "App opens" },
    { from: "launch", to: "welcome", label: "Loaded" },
    { from: "welcome", to: "login", label: "Get started" },
    { from: "login", to: "method" },
    { from: "method", to: "email", label: "Email" },
    { from: "method", to: "has-workspace", label: "Google · SAML SSO · Passkey" },
    { from: "email", to: "code", label: "Login code" },
    { from: "code", to: "has-workspace" },
    { from: "has-workspace", to: "workspace", label: "No" },
    { from: "has-workspace", to: "inbox", label: "Yes" },
    { from: "workspace", to: "tour", label: "Create workspace" },
    { from: "tour", to: "style", label: "Get started" },
    { from: "style", to: "commands", label: "Continue" },
    { from: "commands", to: "github", label: "Continue" },
    { from: "github", to: "invite", label: "Authenticate" },
    { from: "invite", to: "updates", label: "Send invites" },
    { from: "updates", to: "ready", label: "Continue" },
    { from: "ready", to: "first-issues", label: "Open Linear" },
    { from: "first-issues", to: "issues", label: "Got it" },
    { from: "inbox", to: "issues", label: "Issues tab" },
  ],
  groups: [
    {
      id: "email-entry",
      title: "Email entry",
      parent: "email",
      states: [on("Typed", s.emailFilled)],
    },
    { id: "login-code", title: "Login code", parent: "code", states: [on("Pasted", s.codeFilled)] },
    {
      id: "workspace-form",
      title: "Workspace form",
      parent: "workspace",
      states: [
        on("Name typed", s.workspaceFilled),
        on("Region tap", s.region),
        on("EU picked", s.regionEu),
      ],
    },
    {
      id: "subscriptions",
      title: "Subscriptions",
      parent: "updates",
      states: [on("Toggle", s.updatesOn)],
    },
  ],
};
