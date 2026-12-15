import { describe, expect, it } from "vitest";
import { journey } from "./journey";
import { type JourneyGraph, type JourneyLayout, layoutJourney, type Rect } from "./journey-layout";

const phone = { width: 600, height: 1301 };
const desktop = { width: 1440, height: 900 };
const screens = (...ids: string[]) =>
  ids.map((id) => ({ kind: "screen" as const, id, size: phone }));
const states = (parent: string, count: number, size = phone) => ({
  id: `${parent} states`,
  parent,
  states: Array.from({ length: count }, (_, i) => ({
    id: `${parent}.${i}`,
    size,
    on: `Event ${i}`,
  })),
});
const chain = (...ids: string[]) =>
  ids.slice(1).map((to, i) => ({ from: ids[i] as string, to, label: "Continue" }));
const ids = (count: number, prefix = "s") =>
  Array.from({ length: count }, (_, i) => `${prefix}${i}`);

const long = ids(30);
const dense = ids(24, "d");
const graphs: Record<string, JourneyGraph> = {
  linear: journey,
  "one screen": { nodes: screens("a"), edges: [] },
  "a start alone": { nodes: [{ kind: "start", id: "n" }], edges: [] },
  "a long chain": { nodes: screens(...long), edges: chain(...long) },
  "states on every step": {
    nodes: screens("a", "b", "c", "d", "e"),
    edges: chain("a", "b", "c", "d", "e"),
    groups: [states("a", 2), states("b", 5), states("c", 1), states("d", 3), states("e", 12)],
  },
  "loops and errors": {
    nodes: [
      ...screens("cart", "address", "pay"),
      { kind: "decision", id: "ok" },
      ...screens("done", "declined", "support", "other card", "orphan", "orphan 2"),
    ],
    edges: [
      ...chain("cart", "address", "pay", "ok", "done"),
      { from: "ok", to: "declined", label: "Card declined by the bank, try another one" },
      { from: "declined", to: "other card", label: "Change card" },
      { from: "declined", to: "support", label: "Get help" },
      { from: "other card", to: "pay", label: "Retry" },
      { from: "address", to: "cart", label: "Back" },
      { from: "address", to: "cart", label: "Empty cart" },
      { from: "pay", to: "pay", label: "Wrong CVC" },
      { from: "pay.1", to: "support", label: "Help" },
      { from: "orphan", to: "orphan 2" },
    ],
    groups: [states("pay", 2), states("declined", 2), states("address", 3)],
  },
  "a hub": {
    nodes: screens("home", ...ids(15)),
    edges: ids(15).map((to) => ({ from: "home", to, label: "Open" })),
  },
  "an unlinked start first": {
    nodes: [{ kind: "start", id: "n" }, ...screens(...ids(20))],
    edges: chain(...ids(20)),
  },
  "no links": { nodes: screens(...ids(20)), edges: [] },
  "a strip of a screen": {
    nodes: ids(6).map((id) => ({ kind: "screen", id, size: { width: 1440, height: 300 } })),
    edges: ids(6).flatMap((from, i) => [
      { from, to: `s${(i + 1) % 6}` },
      { from, to: `s${(i + 3) % 6}` },
      { from, to: `s${(i + 4) % 6}` },
    ]),
  },
  "long events": {
    nodes: screens("a", "b"),
    edges: [
      { from: "a", to: "b", label: "Pay" },
      { from: "b", to: "a", label: "Card declined by the bank, try again" },
    ],
    groups: ["a", "b"].map((parent) => ({
      id: `${parent} states`,
      parent,
      states: [1, 2].map((i) => ({
        id: `${parent}.${i}`,
        size: phone,
        on: "The user typed a wrong password",
      })),
    })),
  },
  "mixed sizes": {
    nodes: ids(9).map((id, i) => ({ kind: "screen", id, size: i % 2 ? phone : desktop })),
    edges: [...chain(...ids(9)), { from: "s1", to: "s6" }, { from: "s8", to: "s0" }],
    groups: [states("s2", 2, desktop), states("s3", 3), states("s4", 1, desktop)],
  },
  "many branches": {
    nodes: screens(...dense),
    edges: dense
      .slice(1)
      .flatMap((to, i) => [
        { from: dense[Math.floor(i / 3)] as string, to, label: `Tap ${i}` },
        ...(i % 4 === 0 ? [{ from: to, to: dense[(i * 7) % 24] as string, label: "Jump" }] : []),
      ]),
    groups: dense.slice(0, 8).map((id, i) => states(id, (i % 3) + 1)),
  },
};

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (r: Rect): Rect => ({
  x: r.x + 1,
  y: r.y + 1,
  width: r.width - 2,
  height: r.height - 2,
});
const boxes = (layout: JourneyLayout) => [...layout.nodes, ...layout.groups];
const segments = (points: [number, number][]) =>
  points.slice(1).map(([x, y], i) => {
    const [px, py] = points[i] as [number, number];
    return {
      x: Math.min(x, px),
      y: Math.min(y, py),
      width: Math.abs(x - px),
      height: Math.abs(y - py),
    };
  });

describe.each(Object.entries(graphs))("layoutJourney: %s", (_, graph) => {
  const layout = layoutJourney(graph);

  it("places every node, state and link once", () => {
    expect(layout.nodes.map((n) => n.id).sort()).toEqual(graph.nodes.map((n) => n.id).sort());
    expect(layout.groups.flatMap((g) => g.states.map((s) => s.id)).sort()).toEqual(
      (graph.groups ?? []).flatMap((g) => g.states.map((s) => s.id)).sort(),
    );
    expect(layout.links).toHaveLength(graph.edges.length);
  });

  it("gives the same map every time", () => {
    expect(layoutJourney(structuredClone(graph))).toEqual(layout);
  });

  it("keeps nodes and groups apart", () => {
    const all = boxes(layout);
    const hits = all.flatMap((a, i) =>
      all.slice(i + 1).flatMap((b) => (overlap(a, b) ? [`${a.id} / ${b.id}`] : [])),
    );
    expect(hits).toEqual([]);
  });

  it("runs lines straight across or down, around every node and group", () => {
    const hits = layout.links.flatMap((link) =>
      segments(link.points).flatMap((s) => {
        expect(Math.min(s.width, s.height)).toBe(0);
        return boxes(layout).flatMap((box) =>
          overlap(inside(box), s) ? [`${link.id} through ${box.id}`] : [],
        );
      }),
    );
    expect(hits).toEqual([]);
  });

  it("starts and ends each line on its nodes' edges", () => {
    const owner = (id: string) =>
      layout.groups.find((g) => g.states.some((s) => s.id === id))?.parent ?? id;
    layout.links.forEach((link, i) => {
      const edge = graph.edges[i] as JourneyGraph["edges"][number];
      for (const [id, point] of [
        [edge.from, link.points[0]],
        [edge.to, link.points.at(-1)],
      ] as const) {
        const node = layout.nodes.find((n) => n.id === owner(id)) as Rect;
        const [x, y] = point as [number, number];
        const onSide = x === node.x || x === node.x + node.width;
        const onEnd = y === node.y || y === node.y + node.height;
        expect(onSide || onEnd).toBe(true);
        expect(x >= node.x && x <= node.x + node.width).toBe(true);
        expect(y >= node.y && y <= node.y + node.height).toBe(true);
      }
    });
  });

  it("keeps everything inside the bounds", () => {
    const { x, y, width, height } = layout.bounds;
    for (const box of [...boxes(layout), ...layout.links.flatMap((l) => segments(l.points))]) {
      expect(box.x).toBeGreaterThanOrEqual(x);
      expect(box.y).toBeGreaterThanOrEqual(y);
      expect(box.x + box.width).toBeLessThanOrEqual(x + width);
      expect(box.y + box.height).toBeLessThanOrEqual(y + height);
    }
  });
});

// The same estimate the layout uses.
const pill = ({ label, at }: { label?: string; at?: [number, number] }): Rect[] => {
  if (!label || !at) return [];
  const width = Math.ceil(label.length * 6.8) + 18;
  return [{ x: at[0] - width / 2, y: at[1] - 11, width, height: 22 }];
};
const nodeOf = (layout: JourneyLayout, id: string) => {
  const node = layout.nodes.find((each) => each.id === id);
  if (!node) throw new Error(`No node ${id}`);
  return node;
};

describe("layoutJourney", () => {
  it.each(["a hub", "an unlinked start first", "no links", "a long chain", "many branches"])(
    "keeps a map near the shape of a window: %s",
    (name) => {
      const { width, height } = layoutJourney(graphs[name] as JourneyGraph).bounds;
      expect(width / height).toBeGreaterThan(0.8);
      expect(width / height).toBeLessThan(4);
    },
  );

  it.each(["linear", "long events"])("keeps labels clear of screens and each other: %s", (name) => {
    const layout = layoutJourney(graphs[name] as JourneyGraph);
    const pills = [...layout.links, ...layout.groups.flatMap((g) => g.links)].flatMap(pill);
    pills.forEach((each, i) => {
      for (const other of [...boxes(layout), ...pills.slice(i + 1)])
        expect(overlap(each, other)).toBe(false);
    });
  });

  it("uses the middle of a side while it is free", () => {
    const layout = layoutJourney(journey);
    const link = layout.links[journey.edges.findIndex((edge) => edge.from === "inbox")];
    const [inbox, issues] = [nodeOf(layout, "inbox"), nodeOf(layout, "issues")];
    expect(link?.points[0]?.[0]).toBe(inbox.x + inbox.width / 2);
    expect(link?.points.at(-1)?.[0]).toBe(issues.x + issues.width / 2);
  });

  it("keeps other lines off every arrowhead", () => {
    const { links } = layoutJourney(journey);
    for (const link of links) {
      const [x, y] = link.points.at(-1) as [number, number];
      for (const other of links) {
        if (other === link) continue;
        other.points.slice(1).forEach(([x2, y2], i) => {
          const [x1, y1] = other.points[i] as [number, number];
          const dx = Math.max(Math.min(x1, x2) - x, 0, x - Math.max(x1, x2));
          const dy = Math.max(Math.min(y1, y2) - y, 0, y - Math.max(y1, y2));
          expect(Math.hypot(dx, dy), `${other.id} by the end of ${link.id}`).toBeGreaterThan(20);
        });
      }
    }
  });

  it("finds the longest path whatever order the links come in", () => {
    const pairs = ["ac", "cb", "bc", "ab", "cd"];
    const edges = pairs.map(([from, to]) => ({ from: from as string, to: to as string }));
    const layout = layoutJourney({ nodes: screens("a", "b", "c", "d"), edges });
    expect(layout.nodes.map((node) => node.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("puts a start that leads to the first step before it, wherever it is listed", () => {
    const layout = layoutJourney({
      nodes: [...screens("a", "b"), { kind: "start", id: "n" }],
      edges: [
        { from: "n", to: "a" },
        { from: "a", to: "b" },
      ],
    });
    expect(nodeOf(layout, "n").x).toBeLessThan(nodeOf(layout, "a").x);
    expect(layout.nodes.map((node) => node.id)).toEqual(["n", "a", "b"]);
  });

  it("keeps an aside detour off the main path", () => {
    const graph = (aside: boolean): JourneyGraph => ({
      nodes: screens("a", "b", "detour"),
      edges: [
        { from: "a", to: "b" },
        { from: "a", to: "detour", aside },
        { from: "detour", to: "b" },
      ],
    });
    const order = (aside: boolean) => layoutJourney(graph(aside)).nodes.map((n) => n.id);
    expect(order(false)).toEqual(["a", "detour", "b"]);
    expect(order(true)).toEqual(["a", "b", "detour"]);
  });

  it("goes on to the next row from the right, into the left", () => {
    const layout = layoutJourney(journey);
    const at = journey.edges.findIndex((edge) => edge.from === "workspace");
    const from = layout.nodes.find((node) => node.id === "workspace") as Rect;
    const to = layout.nodes.find((node) => node.id === "tour") as Rect;
    expect(to.y).toBeGreaterThan(from.y);
    expect(layout.links[at]?.points[0]?.[0]).toBe(from.x + from.width);
    expect(layout.links[at]?.points.at(-1)?.[0]).toBe(to.x);
    for (const [, y] of layout.links[at]?.points ?? []) expect(y).toBeGreaterThan(from.y);
  });

  it("takes an empty graph", () => {
    expect(layoutJourney({ nodes: [], edges: [] }).nodes).toEqual([]);
  });

  it("names what is wrong in a graph", () => {
    expect(() => layoutJourney({ nodes: screens("a", "a"), edges: [] })).toThrow(
      /"a" is there twice/,
    );
    expect(() => layoutJourney({ nodes: screens("a"), edges: [{ from: "a", to: "b" }] })).toThrow(
      /names "b"/,
    );
    const twice = [states("a", 1), { ...states("b", 1), id: "a states" }];
    expect(() => layoutJourney({ nodes: screens("a", "b"), edges: [], groups: twice })).toThrow(
      /group "a states" is there twice/,
    );
  });
});
