// A phone app's sign-up journey as the Journey review screen lays it out: the main path from
// launch to the first issues, the decisions on it, a second row for people who already have
// a workspace, and the states of a step in groups under it. The screens are Linear Mobile's
// iOS onboarding as Mobbin recorded it; the screenshots are theirs. Positions are fixed map
// units, CSS pixels at 100%; the canvas draws lines between the points given here.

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

/** A phone screenshot: 600 × 1301 pixels, shown at this size on the map. */
export const SHOT = { width: 600, height: 1301 };
export const THUMB = { width: 160, height: Math.round((160 * SHOT.height) / SHOT.width) };
/** The title and the caption above a thumbnail. */
export const LABEL = 48;
export const DECISION = { width: 150, height: 64 };
export const NOTE = { width: 248, height: 128 };
export const CHIP_HEIGHT = 28;

export type JourneyScreen = {
  id: string;
  title: string;
  caption: string;
  image: string;
};

const screen = (id: string, index: number, title: string, caption: string): JourneyScreen => ({
  id,
  title,
  caption,
  image: shot(index),
});

export const journeyScreens = {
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

type Id = keyof typeof journeyScreens;

/** A screen on the map: the top-left corner of its label; the thumbnail sits LABEL lower. */
export type Placed = { screen: JourneyScreen; x: number; y: number };

/** A decision between two ways on: a hexagon with a question, placed by its top-left. */
export type Decision = { id: string; label: string; x: number; y: number };

/** A step's states, in a box under it that its chip opens and closes. */
export type StateGroup = {
  id: string;
  title: string;
  /** The step whose chip opens the group. */
  parent: Id;
  chip: string;
  x: number;
  y: number;
  /** Each state with the event that leads to it, written on its line. */
  states: { id: Id; on: string }[];
};

/** A line between two places; `label` sits at `at`, centred. */
export type Link = {
  points: [number, number][];
  label?: string;
  at?: [number, number];
};

// Two lanes, read like lines of text: signing in on top, the onboarding tour under it, and a
// line back to the start between them. States hang in groups under their step; Inbox, for
// people who already have a workspace, sits at the end of the first lane.
const ROW = 0;
const MID = ROW + LABEL + THUMB.height / 2;
const GAP = 168;

type Item = { screen: Id; into?: string } | { decision: string; label: string; into?: string };

const lane1: Item[] = [
  { screen: "launch", into: "App opens" },
  { screen: "welcome", into: "Loaded" },
  { screen: "login", into: "Get started" },
  { decision: "method", label: "Log-in method?" },
  { screen: "email", into: "Email" },
  { screen: "code", into: "Login code" },
  { decision: "has-workspace", label: "Has a workspace?" },
  { screen: "workspace", into: "No" },
  { screen: "tour", into: "Create workspace" },
];
const lane2: Item[] = [
  { screen: "style" },
  { screen: "commands", into: "Continue" },
  { screen: "github", into: "Continue" },
  { screen: "invite", into: "Authenticate" },
  { screen: "updates", into: "Send invites" },
  { screen: "ready", into: "Continue" },
  { screen: "firstIssues", into: "Open Linear" },
  { screen: "issues", into: "Got it" },
];

export const note = {
  x: 0,
  y: MID - NOTE.height / 2,
  title: "For coding agents",
  steps: [
    "air skills add ui-journey-review",
    "Record every screen and state",
    "Lay out the flow on a canvas",
    "Review it, write REVIEW.md",
  ],
};

export const placed: Placed[] = [];
export const decisions: Decision[] = [];
export const links: Link[] = [];

/** A straight line along a row, its label above the middle. */
function along(x1: number, x2: number, y: number, label?: string): Link {
  return {
    points: [
      [x1, y],
      [x2, y],
    ],
    label,
    at: [(x1 + x2) / 2, y - 16],
  };
}

const xOf: Record<string, number> = {};
const pos = (id: string) => xOf[id] ?? 0;
const cx = (x: number) => x + THUMB.width / 2;
const dMid = (id: string) => pos(id) + DECISION.width / 2;

/** Lays a lane out from `x`, the first item at `x` itself; returns where the last one ends. */
function lay(items: Item[], x: number, y: number, mid: number) {
  let end = x - GAP;
  items.forEach((item, index) => {
    const start = end + GAP;
    if (index > 0 || item.into) links.push(along(end, start, mid, item.into));
    if ("screen" in item) {
      placed.push({ screen: journeyScreens[item.screen], x: start, y });
      xOf[item.screen] = start;
      end = start + THUMB.width;
    } else {
      decisions.push({
        id: item.decision,
        label: item.label,
        x: start,
        y: mid - DECISION.height / 2,
      });
      xOf[item.decision] = start;
      end = start + DECISION.width;
    }
  });
  return end;
}

const lane1End = lay(lane1, note.x + NOTE.width + GAP, ROW, MID);

const chipBottom = (top: number) => top + LABEL + THUMB.height + 12 + CHIP_HEIGHT;
const GROUP_DROP = 96;

/** Room inside a group: its edge, its head and the gap between states. */
export const GROUP = { pad: 24, head: 48, gap: 48 };
const GROUP_HEIGHT = GROUP.head + LABEL + THUMB.height + GROUP.pad;

const group = (
  id: string,
  title: string,
  parent: Id,
  chip: string,
  states: StateGroup["states"],
  top = ROW,
): StateGroup => ({
  id,
  title,
  parent,
  chip,
  x: pos(parent) - GROUP.pad,
  y: chipBottom(top) + GROUP_DROP,
  states,
});

// The second lane starts under Launch, below the first lane's groups.
const RETURN_Y = chipBottom(ROW) + GROUP_DROP + GROUP_HEIGHT + 56;
const ROW2 = RETURN_Y + 64;
const MID2 = ROW2 + LABEL + THUMB.height / 2;
const lane2End = lay(lane2, pos("launch"), ROW2, MID2);

export const groups: StateGroup[] = [
  group("email", "Email entry", "email", "1 state", [{ id: "emailFilled", on: "Typed" }]),
  group("code", "Login code", "code", "1 state", [{ id: "codeFilled", on: "Pasted" }]),
  group("workspace", "Workspace form", "workspace", "3 states", [
    { id: "workspaceFilled", on: "Name typed" },
    { id: "region", on: "Region tap" },
    { id: "regionEu", on: "EU picked" },
  ]),
  group(
    "updates",
    "Subscriptions",
    "updates",
    "1 state",
    [{ id: "updatesOn", on: "Toggle" }],
    ROW2,
  ),
];

/** The chip's top for a group's step; it sits centred under the step's thumbnail. */
export function chipTopOf(g: StateGroup) {
  return g.y - GROUP_DROP - CHIP_HEIGHT;
}

export function groupSize(g: StateGroup) {
  const n = g.states.length;
  return {
    width: GROUP.pad * 2 + n * THUMB.width + (n - 1) * GROUP.gap,
    height: GROUP_HEIGHT,
  };
}

/** Each state's label corner inside its group. */
export function statePlace(g: StateGroup, index: number) {
  return {
    x: g.x + GROUP.pad + index * (THUMB.width + GROUP.gap),
    y: g.y + GROUP.head,
  };
}

/** The lines from a group's chip to each of its states, ending at the group's edge. */
export function groupLinks(g: StateGroup): Link[] {
  const from = cx(pos(g.parent));
  const top = g.y - GROUP_DROP;
  const busY = top + GROUP_DROP / 2;
  return g.states.map((state, index) => {
    const x = cx(statePlace(g, index).x);
    const points: [number, number][] =
      Math.abs(x - from) < 1
        ? [
            [from, top],
            [x, g.y],
          ]
        : [
            [from, top],
            [from, busY],
            [x, busY],
            [x, g.y],
          ];
    return { points, label: state.on, at: [x, busY] };
  });
}

// Back to the start of the second lane: right past the workspace group, down, and left.
const workspaceGroup = groups.find((g) => g.id === "workspace") as StateGroup;
const turnX = workspaceGroup.x + groupSize(workspaceGroup).width + 40;
const inboxX = turnX + 96;
placed.push({ screen: journeyScreens.inbox, x: inboxX, y: ROW });

links.push(
  {
    points: [
      [lane1End, MID],
      [turnX, MID],
      [turnX, RETURN_Y],
      [pos("style") - 72, RETURN_Y],
      [pos("style") - 72, MID2],
      [pos("style"), MID2],
    ],
    label: "Get started",
    at: [(turnX + pos("style")) / 2, RETURN_Y - 16],
  },
  // Google, SAML and passkeys skip the code: over the top, from one decision to the next.
  {
    points: [
      [dMid("method"), MID - DECISION.height / 2],
      [dMid("method"), -64],
      [dMid("has-workspace") - 20, -64],
      [dMid("has-workspace") - 20, MID - DECISION.height / 2 + 6],
    ],
    label: "Google · SAML SSO · Passkey",
    at: [(dMid("method") + dMid("has-workspace")) / 2, -80],
  },
  {
    points: [
      [dMid("has-workspace") + 20, MID - DECISION.height / 2 + 6],
      [dMid("has-workspace") + 20, -128],
      [cx(inboxX), -128],
      [cx(inboxX), ROW],
    ],
    label: "Yes",
    at: [(dMid("has-workspace") + cx(inboxX)) / 2, -144],
  },
  {
    points: [
      [cx(inboxX), ROW + LABEL + THUMB.height],
      [cx(inboxX), MID2],
      [lane2End, MID2],
    ],
    label: "Issues tab",
    at: [(cx(inboxX) + lane2End) / 2, MID2 - 16],
  },
);

/** The whole map's extent, with room around it. */
export const bounds = {
  x: -96,
  y: -200,
  width: inboxX + THUMB.width + 192,
  height: ROW2 + LABEL + THUMB.height + 12 + CHIP_HEIGHT + GROUP_DROP + GROUP_HEIGHT + 296,
};

/** Every screen in review order: each step, then its states. */
export const reviewOrder: { screen: JourneyScreen; depth: 0 | 1 }[] = placed.flatMap((item) => {
  const g = groups.find((each) => journeyScreens[each.parent] === item.screen);
  return [
    { screen: item.screen, depth: 0 as const },
    ...(g?.states ?? []).map((state) => ({
      screen: journeyScreens[state.id],
      depth: 1 as const,
    })),
  ];
});
