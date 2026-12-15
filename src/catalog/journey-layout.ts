// Lays a journey out from its graph alone: no positions in the data, no measuring, no
// randomness, so the same graph always gives the same map.
//
// 1. The main path is the longest way through the graph from its first node. It reads like
//    text: rows from left to right, broken where the map comes closest to ASPECT.
// 2. What is left branches off in lanes under the row it leaves from, side by side where they fit.
// 3. A step's states sit in a group under it, and steps move apart to make room.
// 4. Neighbours on a lane get a straight line. Every other link is routed on a sparse grid
//    around the nodes and groups, paying for length, bends, crossings and shared track.

export type Size = { width: number; height: number };
export type Point = [number, number];
export type Rect = Size & { x: number; y: number };

export type GraphNode =
  /** A screen; `size` is its screenshot's, in pixels. */
  | { kind: "screen"; id: string; size: Size }
  /** A question between two ways on. */
  | { kind: "decision"; id: string }
  /** Where the journey starts; it goes before the path when a link leads from it to the first step. */
  | { kind: "start"; id: string };

export type GraphEdge = {
  from: string;
  to: string;
  label?: string;
  /** Keeps a detour off the main path even when the path through it is the longest. */
  aside?: boolean;
};

export type GraphGroup = {
  id: string;
  /** The step the states belong to. */
  parent: string;
  /** Each state with the event that leads to it. Links can start or end at a state too. */
  states: { id: string; size: Size; on: string }[];
};

export type JourneyGraph = { nodes: GraphNode[]; edges: GraphEdge[]; groups?: GraphGroup[] };

/** A line between two places; `label` sits centred at `at`. */
export type LaidLink = { id: string; points: Point[]; label?: string; at?: Point };

export type LaidNode = Rect & {
  id: string;
  kind: GraphNode["kind"];
  /** The picture's height; the label sits above it. Zero for decisions and starts. */
  image: number;
};

export type LaidGroup = Rect & {
  id: string;
  parent: string;
  chip: { x: number; y: number };
  states: (Rect & { id: string; image: number })[];
  links: LaidLink[];
};

export type JourneyLayout = {
  /** In reading order: each row of the main path, then the branches under it. */
  nodes: LaidNode[];
  groups: LaidGroup[];
  links: LaidLink[];
  /** The map's extent, with room around it. */
  bounds: Rect;
};

/** The title and the caption above a thumbnail. */
export const LABEL = 48;
export const DECISION: Size = { width: 150, height: 64 };
export const START: Size = { width: 80, height: 36 };
export const CHIP = { height: 28, gap: 12 };
/** Room inside a group: its edge, its head and the gap between states. */
export const GROUP = { pad: 24, head: 48, gap: 48 };

const ASPECT = 1.8;
const GAP = 168;
/** From a step's chip down to its group. */
const DROP = 96;
/** The least room between things that aren't neighbours on a lane. */
const CLEAR = 64;
const PADDING = 96;
/**
 * Lines run on tracks this far apart, and stay MARGIN away from everything. The first track
 * leaves room for an arrowhead and its gap between a line and the thing it passes.
 */
const TRACK = 24;
const MARGIN = 10;

/** A thumbnail's size: 160 wide for a phone, 320 for anything wider than tall. */
export function thumbSize(size: Size): Size {
  const width = size.width > size.height ? 320 : 160;
  return { width, height: Math.round((width * size.height) / size.width) };
}

// No measuring: an upper estimate for a pill in 12px text, so the result is the same anywhere.
const labelSize = (text: string): Size => ({
  width: Math.ceil(text.length * 6.8) + 18,
  height: 22,
});

const right = (r: Rect) => r.x + r.width;
const bottom = (r: Rect) => r.y + r.height;
const middle = (r: Rect) => r.x + r.width / 2;
const hit = (a: Rect, b: Rect, room = 0) =>
  a.x < right(b) + room &&
  right(a) > b.x - room &&
  a.y < bottom(b) + room &&
  bottom(a) > b.y - room;

export function layoutJourney(graph: JourneyGraph): JourneyLayout {
  const { edges, groupOf } = check(graph);
  if (graph.nodes.length === 0)
    return { nodes: [], groups: [], links: [], bounds: { x: 0, y: 0, width: 1, height: 1 } };
  const lanes = findLanes(graph, edges);
  const { placed, joined, wraps } = placeBest(graph, edges, groupOf, lanes);
  const links = routeLinks(edges, joined, wraps, placed);

  const nodes = [...placed.nodes.values()];
  const extent: Rect[] = [...nodes, ...placed.groups];
  for (const link of [...links, ...placed.groups.flatMap((group) => group.links)]) {
    for (const [x, y] of link.points) extent.push({ x, y, width: 0, height: 0 });
    if (link.label && link.at) extent.push(labelRect(link.label, link.at));
  }
  const x = Math.min(...extent.map((r) => r.x)) - PADDING;
  const y = Math.min(...extent.map((r) => r.y)) - PADDING;
  return {
    nodes,
    groups: placed.groups,
    links,
    bounds: {
      x,
      y,
      width: Math.max(...extent.map(right)) + PADDING - x,
      height: Math.max(...extent.map(bottom)) + PADDING - y,
    },
  };
}

// ---------- The graph ----------

type Edge = GraphEdge & { id: string };

/** Checks the ids, and moves links that touch a state to the step it belongs to. */
function check(graph: JourneyGraph) {
  const owner = new Map<string, string>();
  const claim = (id: string, by: string) => {
    if (owner.has(id)) throw new Error(`Journey: "${id}" is there twice`);
    owner.set(id, by);
  };
  for (const node of graph.nodes) claim(node.id, node.id);
  const groupOf = new Map<string, GraphGroup>();
  const groupIds = new Set<string>();
  for (const group of graph.groups ?? []) {
    if (groupIds.has(group.id)) throw new Error(`Journey: group "${group.id}" is there twice`);
    groupIds.add(group.id);
    if (graph.nodes.find((node) => node.id === group.parent)?.kind !== "screen")
      throw new Error(`Journey: group "${group.id}" needs a screen, got "${group.parent}"`);
    if (groupOf.has(group.parent))
      throw new Error(`Journey: "${group.parent}" has two groups of states`);
    if (group.states.length === 0) throw new Error(`Journey: group "${group.id}" is empty`);
    groupOf.set(group.parent, group);
    for (const state of group.states) claim(state.id, group.parent);
  }
  const find = (id: string) => {
    const at = owner.get(id);
    if (at === undefined) throw new Error(`Journey: a link names "${id}", which isn't there`);
    return at;
  };
  const edges: Edge[] = graph.edges.map((edge, index) => ({
    ...edge,
    id: `${index}:${edge.from}>${edge.to}`,
    from: find(edge.from),
    to: find(edge.to),
  }));
  return { edges, groupOf };
}

/** A run of nodes read left to right; a branch hangs under `fork`, the node it leaves from. */
type Lane = { ids: string[]; fork?: string };

/** The main path first, then the branches, each after the lane it forks from. */
function findLanes(graph: JourneyGraph, edges: Edge[]): Lane[] {
  const out = new Map<string, Edge[]>(graph.nodes.map((node) => [node.id, []]));
  for (const edge of edges)
    if (!edge.aside && edge.from !== edge.to) out.get(edge.from)?.push(edge);

  // Links that lead back to a node still being walked close a loop: they don't make a path.
  // Which ones those are depends on where the walk turns first, so it goes three ways: by the
  // links' order, by the nodes' order, and by the links from the last one.
  const rank = new Map(graph.nodes.map((node, index) => [node.id, index]));
  const listed = (edge: Edge) => rank.get(edge.to) as number;
  const walks = [
    (each: Edge[]) => each,
    (each: Edge[]) => [...each].sort((x, y) => listed(x) - listed(y)),
    (each: Edge[]) => [...each].reverse(),
  ].map((order) => {
    const forward = new Map<string, string[]>();
    const state = new Map<string, "open" | "done">();
    const walk = (id: string) => {
      state.set(id, "open");
      const next: string[] = [];
      for (const edge of order(out.get(id) ?? [])) {
        if (state.get(edge.to) === "open") continue;
        next.push(edge.to);
        if (!state.has(edge.to)) walk(edge.to);
      }
      forward.set(id, next);
      state.set(id, "done");
    };
    for (const node of graph.nodes) if (!state.has(node.id)) walk(node.id);
    return forward;
  });

  const used = new Set<string>();
  /** The longest run of unused nodes from `id` on one walk; the first link wins a tie. */
  const longestOn = (forward: Map<string, string[]>, id: string) => {
    const best = new Map<string, { length: number; next?: string }>();
    const measure = (at: string): number => {
      const known = best.get(at);
      if (known) return known.length;
      let found: { length: number; next?: string } = { length: 1 };
      for (const next of forward.get(at) ?? []) {
        if (used.has(next)) continue;
        const length = measure(next) + 1;
        if (length > found.length) found = { length, next };
      }
      best.set(at, found);
      return found.length;
    };
    measure(id);
    const ids: string[] = [];
    for (let at: string | undefined = id; at !== undefined; at = best.get(at)?.next) ids.push(at);
    return ids;
  };
  const longest = (id: string) => {
    const runs = walks.map((forward) => longestOn(forward, id));
    const ids = runs.reduce((best, run) => (run.length > best.length ? run : best));
    for (const each of ids) used.add(each);
    return ids;
  };

  // The first node opens the journey, unless it's a start that leads nowhere.
  const isStart = (id: string) => graph.nodes[rank.get(id) as number]?.kind === "start";
  const first =
    graph.nodes.find((node) => node.kind !== "start" || out.get(node.id)?.length) ?? graph.nodes[0];
  if (!first) return [];
  const path = longest(first.id);
  // A start that leads to the first step goes before it, wherever it is listed.
  const lead = isStart(first.id)
    ? undefined
    : edges.find((edge) => edge.to === first.id && isStart(edge.from) && !used.has(edge.from));
  if (lead) used.add(lead.from);
  const lanes: Lane[] = [{ ids: lead ? [lead.from, ...path] : path }];
  while (used.size < graph.nodes.length) {
    const exit = edges.find((edge) => used.has(edge.from) && !used.has(edge.to));
    const start = exit?.to ?? graph.nodes.find((node) => !used.has(node.id))?.id;
    if (start === undefined) break;
    lanes.push({ ids: longest(start), fork: exit?.from });
  }
  return lanes;
}

// ---------- Places ----------

type Placed = { nodes: Map<string, LaidNode>; groups: LaidGroup[] };
/** A placed map with its links between neighbours on a lane, and from a row's end to the next. */
type Plan = { placed: Placed; joined: Set<string>; wraps: Set<string> };
type Parts = { nodes: LaidNode[]; groups: LaidGroup[] };

/** Tries every sensible number of rows and keeps the map closest to ASPECT. */
function placeBest(
  graph: JourneyGraph,
  edges: Edge[],
  groupOf: Map<string, GraphGroup>,
  [main, ...branches]: Lane[],
) {
  const nodeOf = new Map(graph.nodes.map((node) => [node.id, node]));
  const between = new Map<string, Edge>();
  for (const edge of edges) {
    const key = JSON.stringify([edge.from, edge.to]);
    if (!between.has(key)) between.set(key, edge);
  }
  /** The room two neighbours need between them for the longest label on any link they share. */
  const gapBetween = (a: string, b: string) => {
    const shared = edges.filter(
      (edge) => (edge.from === a && edge.to === b) || (edge.from === b && edge.to === a),
    );
    return Math.max(GAP, ...shared.map(({ label }) => (label ? labelSize(label).width + 40 : 0)));
  };
  const edgeTo = (from: string, to: string) => between.get(JSON.stringify([from, to]));
  const sizeOf = (id: string) => {
    const node = nodeOf.get(id) as GraphNode;
    if (node.kind === "screen") {
      const thumb = thumbSize(node.size);
      return { node, width: thumb.width, above: LABEL + thumb.height / 2, below: thumb.height / 2 };
    }
    const { width, height } = node.kind === "decision" ? DECISION : START;
    return { node, width, above: height / 2, below: height / 2 };
  };
  const groupWidth = (group: GraphGroup) => footprint(layGroup(group, { x: 0, y: 0 }, 0, 0)).width;

  /** One lane from `x`, its top at `y`. `lead` nodes at the start hang out to the left. */
  const lay = (ids: string[], x: number, y: number, lead = 0): Parts => {
    const sizes = ids.map(sizeOf);
    const mid = y + Math.max(...sizes.map((size) => size.above));
    const low = mid + Math.max(...sizes.map((size) => size.below));
    const parts: Parts = { nodes: [], groups: [] };
    let at = x;
    let under = -Infinity;
    sizes.forEach(({ node, width, above, below }, index) => {
      const previous = ids[index - 1];
      if (previous !== undefined) at += gapBetween(previous, node.id);
      const group = groupOf.get(node.id);
      const groupAt = (nodeX: number) =>
        layGroup(
          group as GraphGroup,
          { x: nodeX + width / 2, y: mid + below + CHIP.gap },
          nodeX - GROUP.pad,
          low + CHIP.gap + CHIP.height + DROP,
        );
      if (group) at += Math.max(0, under + CLEAR - footprint(groupAt(at)).x);
      parts.nodes.push({
        id: node.id,
        kind: node.kind,
        x: at,
        y: mid - above,
        width,
        height: above + below,
        image: node.kind === "screen" ? below * 2 : 0,
      });
      if (group) {
        const laid = groupAt(at);
        parts.groups.push(laid);
        under = right(footprint(laid));
      }
      at += width;
    });
    if (lead > 0) {
      const start = parts.nodes[lead];
      if (start) shift(parts, x - start.x, 0);
    }
    return parts;
  };

  const path = main?.ids ?? [];
  // A start that opens the journey stands out to the left, so every row starts under step one.
  const lead = path.length > 1 && nodeOf.get(path[0] as string)?.kind === "start" ? 1 : 0;
  const inRow = new Set<string>();
  for (let i = 1; i < path.length; i++)
    inRow.add(edgeTo(path[i - 1] as string, path[i] as string)?.id ?? "");
  const loose = edges.length - inRow.size;
  const rowGap = CLEAR + TRACK * Math.min(4 + loose, 12);

  const place = (rows: string[][], limit: number): Plan => {
    const all: Placed = { nodes: new Map(), groups: [] };
    const joined = new Set<string>();
    const wraps = new Set<string>();
    const wrap = (from: string[] | undefined, to: string[]) => {
      const edge = from && edgeTo(from.at(-1) as string, to[0] as string);
      if (edge) wraps.add(edge.id);
    };
    const bandOf = new Map<string, number>();
    rows.forEach((row, index) => row.forEach((id) => bandOf.set(id, index)));
    const hung = branches.map((lane) => {
      const band = (lane.fork === undefined ? undefined : bandOf.get(lane.fork)) ?? rows.length - 1;
      for (const id of lane.ids) bandOf.set(id, band);
      return { lane, band };
    });
    const join = (ids: string[]) => {
      for (let i = 1; i < ids.length; i++) {
        const edge = edgeTo(ids[i - 1] as string, ids[i] as string);
        if (edge) joined.add(edge.id);
      }
    };
    let top = 0;
    rows.forEach((row, band) => {
      const boxes: Rect[] = [];
      const add = (parts: Parts) => {
        for (const node of parts.nodes) {
          all.nodes.set(node.id, node);
          const group = parts.groups.find((each) => each.parent === node.id);
          boxes.push(group ? { ...node, height: group.y - DROP - node.y } : node);
        }
        for (const group of parts.groups) {
          all.groups.push(group);
          boxes.push(footprint(group));
        }
      };
      add(lay(row, 0, top, band === 0 ? lead : 0));
      join(row);
      wrap(rows[band - 1], row);
      const below = Math.max(...row.map((id) => bottom(all.nodes.get(id) as LaidNode)));
      for (const { lane } of hung.filter((each) => each.band === band)) {
        const fork = lane.fork === undefined ? undefined : all.nodes.get(lane.fork);
        const from = lane.ids[0] as string;
        // Straight under a decision; under the next step's place after a screen.
        const x =
          fork === undefined
            ? 0
            : fork.kind === "screen"
              ? right(fork) + GAP
              : middle(fork) - sizeOf(from).width / 2;
        let y = Math.max(below, fork ? bottom(fork) : 0) + CHIP.gap + CHIP.height + DROP;
        let previous: string[] | undefined;
        for (const piece of split(lane.ids, (ids) => width(lay(ids, 0, 0)) <= limit)) {
          const parts = lay(piece, x, y);
          settle(parts, boxes, limit);
          add(parts);
          join(piece);
          wrap(previous, piece);
          previous = piece;
          y = Math.max(...parts.nodes.map(bottom)) + CLEAR;
        }
      }
      top = Math.max(...boxes.map(bottom)) + rowGap;
    });
    return { placed: all, joined, wraps };
  };

  // The main path can be short next to its branches: then this is the width that suits them all.
  const area = graph.nodes.reduce((sum, { id }) => {
    const { width: w, above, below } = sizeOf(id);
    const group = groupOf.get(id);
    const box = group && footprint(layGroup(group, { x: 0, y: 0 }, 0, 0));
    return (
      sum + (Math.max(w, box?.width ?? 0) + GAP) * (above + below + (box?.height ?? 0) + CLEAR)
    );
  }, 0);
  const roomy = Math.sqrt(area * ASPECT);

  const natural = path.slice(lead).map((id) => {
    const group = groupOf.get(id);
    return GAP + Math.max(sizeOf(id).width, group ? groupWidth(group) - GAP : 0);
  });
  let best: Plan | undefined;
  let bestScore = Infinity;
  let last = 0;
  for (let count = 1; count <= natural.length; count++) {
    const lengths = balance(natural, count);
    if (lengths.length === last) continue;
    last = lengths.length;
    let start = lead;
    const rows = lengths.map((length) => path.slice(start, (start += length)));
    if (lead) rows[0]?.unshift(path[0] as string);
    const limit = Math.max(...rows.map((row) => width(lay(row, 0, 0))));
    for (const each of branches.length > 0 && roomy > limit ? [limit, roomy] : [limit]) {
      const plan = place(rows, each);
      const box = extentOf([...plan.placed.nodes.values(), ...plan.placed.groups]);
      const score = Math.abs(Math.log(box.width / box.height / ASPECT));
      if (score < bestScore) {
        bestScore = score;
        best = plan;
      }
    }
  }
  // No rows to try when a start is all there is.
  return best ?? place([path], Infinity);
}

function extentOf(rects: Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    width: Math.max(...rects.map(right)) - x,
    height: Math.max(...rects.map(bottom)) - y,
  };
}

const width = (parts: Parts) => extentOf([...parts.nodes, ...parts.groups]).width;

/** Moves a lane with everything on it. */
function shift(parts: Parts, dx: number, dy: number) {
  const move = (r: { x: number; y: number }) => {
    r.x += dx;
    r.y += dy;
  };
  parts.nodes.forEach(move);
  for (const group of parts.groups) {
    move(group);
    move(group.chip);
    group.states.forEach(move);
    for (const link of group.links) {
      link.points = link.points.map(([x, y]): Point => [x + dx, y + dy]);
      if (link.at) link.at = [link.at[0] + dx, link.at[1] + dy];
    }
  }
}

/**
 * Moves a lane to the nearest free place: to the right while it stays within `limit`, and
 * down to where the first thing in the way ends when nothing is free on that level.
 */
function settle(parts: Parts, boxes: Rect[], limit: number) {
  const own = () => [...parts.nodes, ...parts.groups.map(footprint)];
  const start = Math.min(...own().map((r) => r.x));
  for (;;) {
    let down = Infinity;
    for (;;) {
      const mine = own();
      const box = boxes.find((each) => mine.some((r) => hit(r, each, CLEAR)));
      if (!box) return;
      const touching = mine.filter((r) => hit(r, box, CLEAR));
      // Both moves pass the box, so each is more than zero and this ends.
      down = Math.min(down, bottom(box) + CLEAR - Math.min(...touching.map((r) => r.y)));
      const aside = right(box) + CLEAR - Math.min(...touching.map((r) => r.x));
      if (Math.max(...mine.map(right)) + aside > limit) break;
      shift(parts, aside, 0);
    }
    shift(parts, start - Math.min(...own().map((r) => r.x)), down);
  }
}

/** Breaks a lane into the fewest runs that fit. */
function split(ids: string[], fits: (ids: string[]) => boolean) {
  const runs: string[][] = [];
  for (const id of ids) {
    const run = runs.at(-1);
    if (run && fits([...run, id])) run.push(id);
    else runs.push([id]);
  }
  return runs;
}

/** Splits widths into at most `count` runs with the widest run as narrow as it can be. */
function balance(widths: number[], count: number) {
  const fill = (limit: number) => {
    const lengths: number[] = [];
    let sum = Infinity;
    for (const each of widths) {
      if (sum + each > limit) {
        lengths.push(0);
        sum = 0;
      }
      sum += each;
      lengths[lengths.length - 1] = (lengths.at(-1) ?? 0) + 1;
    }
    return lengths;
  };
  let low = Math.max(...widths);
  let high = widths.reduce((sum, each) => sum + each, 0);
  while (low < high) {
    const half = Math.floor((low + high) / 2);
    if (fill(half).length <= count) high = half;
    else low = half + 1;
  }
  return fill(high);
}

/** What a group takes up: its box, the lines down to it and the labels on them. */
function footprint(group: LaidGroup): Rect {
  const y = group.y - DROP;
  const across = [
    group,
    ...group.links.flatMap(({ label, at }) => (label && at ? [labelRect(label, at)] : [])),
  ];
  const x = Math.min(...across.map((r) => r.x));
  return { x, y, width: Math.max(...across.map(right)) - x, height: bottom(group) - y };
}

/** The room between two states: more than GROUP.gap when their labels are long. */
function stateGap(a: GraphGroup["states"][number], b: GraphGroup["states"][number]) {
  const half = (state: typeof a) => (labelSize(state.on).width - thumbSize(state.size).width) / 2;
  return Math.max(GROUP.gap, Math.ceil(half(a) + half(b)) + 12);
}

function layGroup(group: GraphGroup, chip: { x: number; y: number }, x: number, y: number) {
  let at = x + GROUP.pad;
  const states = group.states.map((state, index) => {
    const previous = group.states[index - 1];
    if (previous) at += stateGap(previous, state);
    const thumb = thumbSize(state.size);
    const place = {
      id: state.id,
      x: at,
      y: y + GROUP.head,
      width: thumb.width,
      height: LABEL + thumb.height,
      image: thumb.height,
    };
    at += thumb.width;
    return place;
  });
  const from = chip.y + CHIP.height;
  const bus = y - DROP / 2;
  const links = group.states.map((state, index): LaidLink => {
    const to = middle(states[index] as Rect);
    const bends: Point[] =
      Math.abs(to - chip.x) < 1
        ? []
        : [
            [chip.x, bus],
            [to, bus],
          ];
    return {
      id: state.id,
      points: [[chip.x, from], ...bends, [to, y]],
      label: state.on,
      at: [to, bus],
    };
  });
  return {
    id: group.id,
    parent: group.parent,
    chip,
    x,
    y,
    width: at + GROUP.pad - x,
    height: GROUP.head + Math.max(...states.map((state) => state.height)) + GROUP.pad,
    states,
    links,
  };
}

// ---------- Lines ----------

type Segment = { x1: number; y1: number; x2: number; y2: number };
type Port = { key: string; x: number; y: number; dx: number; dy: number; cost: number };

function segmentsOf(points: Point[]): Segment[] {
  return points.slice(1).map(([x, y], index) => {
    const [px, py] = points[index] as Point;
    return { x1: Math.min(px, x), y1: Math.min(py, y), x2: Math.max(px, x), y2: Math.max(py, y) };
  });
}

function labelRect(text: string, [x, y]: Point): Rect {
  const { width: w, height } = labelSize(text);
  return { x: x - w / 2, y: y - height / 2, width: w, height };
}

const asRect = (s: Segment): Rect => ({
  x: s.x1,
  y: s.y1,
  width: s.x2 - s.x1,
  height: s.y2 - s.y1,
});

/** What each step off a side's middle costs: more than the 24px of line it can save. */
const ASIDE = 40;

/** Where a line can leave or enter a node: right and left at the picture's middle, or above and below. */
function portsOf(node: LaidNode, hasGroup: boolean, way: "out" | "in"): Port[] {
  const out = way === "out";
  const ports: Port[] = [];
  const mid = bottom(node) - (node.image || node.height) / 2;
  const add = (side: string, x: number, y: number, dx: number, dy: number, cost: number) =>
    ports.push({ key: `${node.id} ${side}`, x, y, dx, dy, cost });
  // A decision's sides are points, so one line each; a screen has room for more.
  for (const k of node.kind === "decision" ? [0] : [0, -1, 1, -2, 2]) {
    const offset = k * 24;
    // A low picture has room for fewer.
    if (k !== 0 && Math.abs(offset) + 8 > (node.image || node.height) / 2) continue;
    add(`right ${k}`, right(node), mid + offset, 1, 0, (out ? 0 : 160) + Math.abs(k) * ASIDE);
    add(`left ${k}`, node.x, mid + offset, -1, 0, (out ? 200 : 0) + Math.abs(k) * ASIDE);
  }
  for (const k of [0, -1, 1]) {
    const x = middle(node) + k * 24;
    add(`top ${k}`, x, node.y, 0, -1, 60 + Math.abs(k) * ASIDE);
    if (!hasGroup)
      add(`bottom ${k}`, x, bottom(node), 0, 1, (out ? 40 : 100) + Math.abs(k) * ASIDE);
  }
  return ports;
}

function routeLinks(
  edges: Edge[],
  joined: Set<string>,
  wraps: Set<string>,
  { nodes, groups }: Placed,
): LaidLink[] {
  const groupOf = new Map(groups.map((group) => [group.parent, group]));
  const obstacles: Rect[] = [...nodes.values()].map((node) => {
    const group = groupOf.get(node.id);
    return group ? { ...node, height: group.y - DROP - node.y } : node;
  });
  for (const group of groups) obstacles.push(footprint(group));

  const lines: Segment[] = [];
  const labels: Rect[] = [];
  const taken = new Map<string, "out" | "in">();
  const done = new Map<string, LaidLink>();
  const finish = (edge: Edge, points: Point[]) => {
    lines.push(...segmentsOf(points));
    done.set(edge.id, { id: edge.id, points, label: edge.label });
  };
  const nameLine = (edge: Edge) => {
    const link = done.get(edge.id);
    if (!link?.label) return;
    link.at = labelPlace(link.label, link.points, obstacles, lines, labels);
    labels.push(labelRect(link.label, link.at));
  };
  const nodeAt = (id: string) => nodes.get(id) as LaidNode;

  for (const edge of edges) {
    if (!joined.has(edge.id)) continue;
    const from = nodeAt(edge.from);
    const to = nodeAt(edge.to);
    const y = bottom(from) - (from.image || from.height) / 2;
    taken.set(`${from.id} right 0`, "out");
    taken.set(`${to.id} left 0`, "in");
    finish(edge, [
      [right(from), y],
      [to.x, y],
    ]);
    nameLine(edge);
  }

  // The way on to the next row goes first: it's the main line, so the others make way for it.
  const loose = edges.filter((edge) => !joined.has(edge.id));
  const rest = [
    ...loose.filter((edge) => wraps.has(edge.id)),
    ...loose.filter((edge) => !wraps.has(edge.id)),
  ];
  if (rest.length > 0) {
    const ends = rest.map((edge) => {
      const out = portsOf(nodeAt(edge.from), groupOf.has(edge.from), "out");
      const into = portsOf(nodeAt(edge.to), groupOf.has(edge.to), "in");
      // On to the next row as text goes: out on the right, in on the left.
      return wraps.has(edge.id)
        ? { edge, out: out.filter((p) => p.dx === 1), into: into.filter((p) => p.dx === -1) }
        : { edge, out, into };
    });
    const grid = makeGrid(
      obstacles,
      ends.flatMap(({ out, into }) => [...out, ...into]),
    );
    for (const { edge, out, into } of ends) {
      const price = (way: "out" | "in") => (port: Port) => {
        const use = taken.get(port.key);
        return { ...port, cost: port.cost + (use === undefined ? 0 : use === way ? 150 : 400) };
      };
      const find = (top: number) =>
        findRoute(grid, out.map(price("out")), into.map(price("in")), lines, labels, top);
      // It also never climbs above its own row, which would take it over the whole map.
      const route =
        (wraps.has(edge.id) ? find(Math.min(...out.map((port) => port.y))) : undefined) ??
        find(-Infinity);
      if (!route) throw new Error(`Journey: no way for the line ${edge.id}`);
      taken.set(route.from.key, "out");
      taken.set(route.to.key, "in");
      finish(edge, route.points);
    }
    // After every line is in, so a label can keep clear of them all.
    for (const { edge } of ends) nameLine(edge);
  }
  return edges.map((edge) => done.get(edge.id) as LaidLink);
}

/** The spot for a label: by its line's longest runs, where it covers the least. */
function labelPlace(
  text: string,
  points: Point[],
  obstacles: Rect[],
  lines: Segment[],
  labels: Rect[],
): Point {
  const own = new Set(segmentsOf(points).map((s) => JSON.stringify(s)));
  const others = lines.filter((line) => !own.has(JSON.stringify(line))).map(asRect);
  const { width: w } = labelSize(text);
  let best: Point = points[0] as Point;
  let bestCost = Infinity;
  for (const s of segmentsOf(points)) {
    const flat = s.y1 === s.y2;
    const length = flat ? s.x2 - s.x1 : s.y2 - s.y1;
    for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
      const x = s.x1 + (s.x2 - s.x1) * t;
      const y = s.y1 + (s.y2 - s.y1) * t;
      const spots: Point[] = flat
        ? [
            [x, y - 16],
            [x, y + 16],
          ]
        : [[x, y]];
      spots.forEach((at, index) => {
        const box = labelRect(text, at);
        const cost =
          obstacles.filter((r) => hit(r, box, 2)).length * 5000 +
          labels.filter((r) => hit(r, box, 4)).length * 5000 +
          others.filter((r) => hit(r, box, 1)).length * 800 +
          Math.max(0, (flat ? w : 22) + 24 - length) * 8 +
          Math.abs(t - 0.5) * 200 +
          index * 40 +
          (flat ? 0 : 60) -
          Math.min(length, 600) / 4;
        if (cost < bestCost) {
          bestCost = cost;
          best = at;
        }
      });
    }
  }
  return best;
}

type Grid = {
  xs: number[];
  ys: number[];
  /** Whether the step right of, and below, each point is free. */
  free: [Uint8Array, Uint8Array];
};

/** Tracks along every edge of every obstacle, and through every port. */
function makeGrid(obstacles: Rect[], ports: Port[]): Grid {
  const axis = (exact: number[], tracks: number[]) => {
    const all = [...new Set(exact)].sort((a, b) => a - b);
    const kept = [...all];
    for (const track of tracks)
      if (kept.every((each) => Math.abs(each - track) >= 6)) kept.push(track);
    return kept.sort((a, b) => a - b);
  };
  const steps = [1, 2, 3, 4];
  const xs = axis(
    ports.map((port) => port.x + port.dx * TRACK),
    steps.flatMap((k) => obstacles.flatMap((r) => [r.x - k * TRACK, right(r) + k * TRACK])),
  );
  const ys = axis(
    ports.map((port) => port.y + port.dy * TRACK),
    steps.flatMap((k) => obstacles.flatMap((r) => [r.y - k * TRACK, bottom(r) + k * TRACK])),
  );
  const size = xs.length * ys.length;
  const free: Grid["free"] = [new Uint8Array(size), new Uint8Array(size)];
  const open = (x1: number, y1: number, x2: number, y2: number) =>
    obstacles.every(
      (r) =>
        x2 <= r.x - MARGIN ||
        x1 >= right(r) + MARGIN ||
        y2 <= r.y - MARGIN ||
        y1 >= bottom(r) + MARGIN,
    );
  ys.forEach((y, j) =>
    xs.forEach((x, i) => {
      const at = j * xs.length + i;
      const nextX = xs[i + 1];
      const nextY = ys[j + 1];
      if (nextX !== undefined && open(x, y, nextX, y)) free[0][at] = 1;
      if (nextY !== undefined && open(x, y, x, nextY)) free[1][at] = 1;
    }),
  );
  return { xs, ys, free };
}

const BEND = 60;
const CROSSING = 90;
const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/** The cheapest way from one of `starts` to one of `goals`: Dijkstra over point and direction. */
function findRoute(
  { xs, ys, free }: Grid,
  starts: Port[],
  goals: Port[],
  lines: Segment[],
  labels: Rect[],
  top: number,
) {
  const columns = xs.length;
  const count = columns * ys.length;
  const column = new Map(xs.map((x, i) => [x, i]));
  const row = new Map(ys.map((y, j) => [y, j]));
  const pointAt = (port: Port) =>
    (row.get(port.y + port.dy * TRACK) as number) * columns +
    (column.get(port.x + port.dx * TRACK) as number);
  const directionOf = (dx: number, dy: number) =>
    DIRECTIONS.findIndex(([x, y]) => x === dx && y === dy);

  const labelled = labels.map((r): Segment => ({ x1: r.x, y1: r.y, x2: right(r), y2: bottom(r) }));
  /** What a step costs on top of its length: crossing lines, running along them, covering labels. */
  const extra = (x1: number, y1: number, x2: number, y2: number) => {
    const flat = y1 === y2;
    let cost = 0;
    for (const line of lines) {
      const lineFlat = line.y1 === line.y2;
      if (flat === lineFlat) {
        const apart = flat ? Math.abs(line.y1 - y1) : Math.abs(line.x1 - x1);
        if (apart >= MARGIN) continue;
        const shared = flat
          ? Math.min(line.x2, x2) - Math.max(line.x1, x1)
          : Math.min(line.y2, y2) - Math.max(line.y1, y1);
        if (shared > 0) cost += 60 + shared * 4;
      } else if (
        // Half-open, so a line through a grid point is crossed once.
        flat
          ? line.x1 > x1 && line.x1 <= x2 && line.y1 <= y1 && line.y2 >= y1
          : line.y1 > y1 && line.y1 <= y2 && line.x1 <= x1 && line.x2 >= x1
      )
        cost += CROSSING;
    }
    for (const r of labelled) if (x1 < r.x2 && x2 > r.x1 && y1 < r.y2 && y2 > r.y1) cost += 200;
    return cost;
  };
  const stepCost = [new Float64Array(count).fill(-1), new Float64Array(count).fill(-1)] as const;
  const costOf = (at: number, axis: 0 | 1) => {
    const known = stepCost[axis][at] as number;
    if (known >= 0) return known;
    const x = xs[at % columns] as number;
    const y = ys[Math.floor(at / columns)] as number;
    const x2 = axis === 0 ? (xs[(at % columns) + 1] as number) : x;
    const y2 = axis === 1 ? (ys[Math.floor(at / columns) + 1] as number) : y;
    const cost = x2 - x + (y2 - y) + extra(x, y, x2, y2);
    stepCost[axis][at] = cost;
    return cost;
  };

  const costs = new Float64Array(count * 4).fill(Infinity);
  const before = new Int32Array(count * 4).fill(-1);
  const startAt = new Map<number, Port>();
  const heap = new Heap();
  for (const port of starts) {
    const state = pointAt(port) * 4 + directionOf(port.dx, port.dy);
    if (port.cost < (costs[state] as number)) {
      costs[state] = port.cost;
      startAt.set(state, port);
      heap.push(port.cost, state);
    }
  }
  const goalAt = new Map<number, Port>();
  for (const port of goals) {
    const state = pointAt(port) * 4 + directionOf(-port.dx, -port.dy);
    if (port.cost < (goalAt.get(state)?.cost ?? Infinity)) goalAt.set(state, port);
  }

  let end = -1;
  let endCost = Infinity;
  for (let item = heap.pop(); item && item.cost < endCost; item = heap.pop()) {
    const { cost, state } = item;
    if (cost > (costs[state] as number)) continue;
    const goal = goalAt.get(state);
    if (goal && cost + goal.cost < endCost) {
      endCost = cost + goal.cost;
      end = state;
    }
    const at = state >> 2;
    const heading = state & 3;
    for (let turn = 0; turn < 4; turn++) {
      if (turn === (heading + 2) % 4) continue;
      const axis = (turn % 2) as 0 | 1;
      const stride = axis === 0 ? 1 : columns;
      const next = turn < 2 ? at + stride : at - stride;
      const step = turn < 2 ? at : next;
      if (step < 0 || free[axis][step] !== 1) continue;
      if ((ys[Math.floor(next / columns)] as number) < top) continue;
      const total = cost + costOf(step, axis) + (turn === heading ? 0 : BEND);
      const nextState = next * 4 + turn;
      if (total < (costs[nextState] as number)) {
        costs[nextState] = total;
        before[nextState] = state;
        heap.push(total, nextState);
      }
    }
  }
  if (end < 0) return undefined;

  const to = goalAt.get(end) as Port;
  const points: Point[] = [[to.x, to.y]];
  let state = end;
  for (;;) {
    const at = state >> 2;
    points.push([xs[at % columns] as number, ys[Math.floor(at / columns)] as number]);
    const previous = before[state] as number;
    if (previous < 0) break;
    state = previous;
  }
  const from = startAt.get(state) as Port;
  points.push([from.x, from.y]);
  return { from, to, points: straighten(points.reverse()) };
}

/** Drops the points a line passes straight through. */
function straighten(points: Point[]) {
  return points.filter((point, index) => {
    const before = points[index - 1];
    const after = points[index + 1];
    if (!before || !after) return true;
    return !(
      (before[0] === point[0] && after[0] === point[0]) ||
      (before[1] === point[1] && after[1] === point[1])
    );
  });
}

/** A binary heap; equal costs come out by state, so ties never depend on anything else. */
class Heap {
  private items: { cost: number; state: number }[] = [];

  private less(a: number, b: number) {
    const x = this.items[a] as { cost: number; state: number };
    const y = this.items[b] as { cost: number; state: number };
    return x.cost < y.cost || (x.cost === y.cost && x.state < y.state);
  }

  private swap(a: number, b: number) {
    const item = this.items[a] as { cost: number; state: number };
    this.items[a] = this.items[b] as { cost: number; state: number };
    this.items[b] = item;
  }

  push(cost: number, state: number) {
    this.items.push({ cost, state });
    let at = this.items.length - 1;
    while (at > 0) {
      const parent = (at - 1) >> 1;
      if (!this.less(at, parent)) break;
      this.swap(at, parent);
      at = parent;
    }
  }

  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (!top || !last || this.items.length === 0) return top;
    this.items[0] = last;
    let at = 0;
    for (;;) {
      let least = at;
      for (const child of [at * 2 + 1, at * 2 + 2])
        if (child < this.items.length && this.less(child, least)) least = child;
      if (least === at) return top;
      this.swap(at, least);
      at = least;
    }
  }
}
