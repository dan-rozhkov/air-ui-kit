import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "./cn";

// A workflow drawn as a graph: step cards placed on a grid of lanes and rows, joined by
// orthogonal lines with arrowheads. "down" runs the flow top to bottom with lanes side
// by side; "right" turns the same grid a quarter, so the flow runs left to right.
// Next-step lines are solid; a step's on-fail return is dashed and goes round the side.
// The cards are measured after they render, so the lines follow the density and the
// detailed view.

export type WorkflowDirection = "down" | "right";

export type WorkflowGateTone = "info" | "warning" | "success";

export type WorkflowNode = {
  id: string;
  title: string;
  /** Across the flow: 0, 1, or 0.5 for a step centred over two lanes. */
  lane: number;
  /** Along the flow, from 0. */
  row: number;
  /** On the right of the title: the worker's Chip, or a Decision chip. */
  end?: ReactNode;
  /** What has to hold before the flow moves on, under the title. */
  gate?: { icon: ReactNode; label: string; tone: WorkflowGateTone };
  /** Shown in the detailed view: the first lines of the instructions. */
  detail?: string;
  /** A decision's outcomes, in a strip at the bottom; each one starts its own line. */
  branches?: { id: string; label: string }[];
};

export type WorkflowEdge = {
  from: string;
  to: string;
  /** The decision outcome the line leaves from. */
  branch?: string;
  /** "return": where the work goes back when the step fails. */
  kind?: "next" | "return";
};

const gateTones: Record<WorkflowGateTone, string> = {
  info: "text-link",
  warning: "text-warning",
  success: "text-success",
};

const NODE_WIDTH = 240;
const GAP_ALONG = 56;
const GAP_ACROSS = 40;
const PAD = 40;
const START_GAP = 32;

/** A box in flow terms: m along the flow, c across it. */
type Box = { m0: number; m1: number; c0: number; c1: number };
type Point = [number, number];

const mid = (a: number, b: number) => (a + b) / 2;

/** A polyline with its inner corners rounded. */
function roundedPath(points: Point[], radius = 6) {
  const [first, ...rest] = points;
  if (!first) return "";
  let d = `M${first[0]} ${first[1]}`;
  for (let i = 0; i < rest.length; i++) {
    const p = rest[i] as Point;
    const prev = (i === 0 ? first : rest[i - 1]) as Point;
    const next = rest[i + 1];
    if (!next) {
      d += ` L${p[0]} ${p[1]}`;
      break;
    }
    const inLen = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    const outLen = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    if (r < 0.5) {
      d += ` L${p[0]} ${p[1]}`;
      continue;
    }
    const a: Point = [p[0] - ((p[0] - prev[0]) / inLen) * r, p[1] - ((p[1] - prev[1]) / inLen) * r];
    const b: Point = [
      p[0] + ((next[0] - p[0]) / outLen) * r,
      p[1] + ((next[1] - p[1]) / outLen) * r,
    ];
    d += ` L${a[0]} ${a[1]} Q${p[0]} ${p[1]} ${b[0]} ${b[1]}`;
  }
  return d;
}

/** An open arrowhead at the end of the last segment. */
function arrowHead(points: Point[]) {
  const end = points.at(-1);
  const before = points.at(-2);
  if (!end || !before) return "";
  const len = Math.hypot(end[0] - before[0], end[1] - before[1]) || 1;
  const dx = (end[0] - before[0]) / len;
  const dy = (end[1] - before[1]) / len;
  const back: Point = [end[0] - dx * 5, end[1] - dy * 5];
  return `M${back[0] - dy * 4} ${back[1] + dx * 4} L${end[0]} ${end[1]} L${back[0] + dy * 4} ${back[1] - dx * 4}`;
}

/** Drops points that sit on a straight line between their neighbours. */
function simplify(points: Point[]) {
  return points.filter((p, i) => {
    const a = points[i - 1];
    const b = points[i + 1];
    if (!a || !b) return true;
    return !(
      (Math.abs(a[0] - p[0]) < 0.5 && Math.abs(b[0] - p[0]) < 0.5) ||
      (Math.abs(a[1] - p[1]) < 0.5 && Math.abs(b[1] - p[1]) < 0.5)
    );
  });
}

export function WorkflowCanvas({
  "aria-label": label,
  nodes,
  edges,
  selected,
  onSelect,
  direction = "down",
  detailed = false,
  zoom = 1,
  startLabel = "Start",
  className,
}: {
  "aria-label": string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  direction?: WorkflowDirection;
  detailed?: boolean;
  /** 1 is 100%. */
  zoom?: number;
  startLabel?: string;
  className?: string;
}) {
  const cards = useRef(new Map<string, HTMLElement>());
  const ports = useRef(new Map<string, HTMLElement>());
  const startRef = useRef<HTMLSpanElement>(null);
  // Measured sizes: each card's height, each outcome's centre from the card's left edge.
  const [sizes, setSizes] = useState<{
    heights: Record<string, number>;
    ports: Record<string, number>;
    start: [number, number];
    header: number;
  }>({ heights: {}, ports: {}, start: [44, 22], header: 40 });

  useLayoutEffect(() => {
    const measure = () => {
      const heights: Record<string, number> = {};
      for (const [id, el] of cards.current) heights[id] = el.offsetHeight;
      const portCentres: Record<string, number> = {};
      for (const [id, el] of ports.current) portCentres[id] = el.offsetLeft + el.offsetWidth / 2;
      const s = startRef.current;
      const start: [number, number] = s ? [s.offsetWidth, s.offsetHeight] : [44, 22];
      const firstCard = cards.current.values().next().value;
      const header = (firstCard?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 40;
      const next = { heights, ports: portCentres, start, header };
      setSizes((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of cards.current.values()) observer.observe(el);
    return () => observer.disconnect();
  }, [nodes, detailed, direction]);

  const tallest = Math.max(72, ...nodes.map((n) => sizes.heights[n.id] ?? 72));
  const down = direction === "down";
  // Steps along and across the flow, in pixels.
  const along = (down ? tallest : NODE_WIDTH) + GAP_ALONG;
  const across = (down ? NODE_WIDTH : tallest) + GAP_ACROSS;
  const [startW, startH] = sizes.start;
  const startDepth = (down ? startH : startW) + START_GAP;

  const boxes = new Map<string, Box>();
  for (const n of nodes) {
    const h = sizes.heights[n.id] ?? 72;
    const m0 = PAD + startDepth + n.row * along;
    const c0 = PAD + n.lane * across;
    boxes.set(n.id, {
      m0,
      m1: m0 + (down ? h : NODE_WIDTH),
      c0,
      c1: c0 + (down ? NODE_WIDTH : h),
    });
  }
  const all = [...boxes.values()];
  const farC = Math.max(0, ...all.map((b) => b.c1));
  const farM = Math.max(0, ...all.map((b) => b.m1));
  const xy = (m: number, c: number): Point => (down ? [c, m] : [m, c]);
  // Where a line meets a card across the flow: its centre going down; its title row going
  // right, so cards of different heights still join with straight lines.
  const centreC = (b: Box) => (down ? mid(b.c0, b.c1) : b.c0 + sizes.header / 2);
  const centreM = (b: Box) => (down ? mid(b.m0, b.m1) : mid(b.m0, b.m1));
  /** Whether a line across at c, from m0 to m1, would run through a card other than a or b. */
  const blocked = (c: number, m0: number, m1: number, skip: Box[]) =>
    all.some(
      (box) =>
        !skip.includes(box) &&
        box.c0 - 4 < c &&
        box.c1 + 4 > c &&
        box.m0 < Math.max(m0, m1) &&
        box.m1 > Math.min(m0, m1),
    );

  const lines = edges.flatMap((edge, i) => {
    const a = boxes.get(edge.from);
    const b = boxes.get(edge.to);
    if (!a || !b) return [];
    const from = nodes.find((n) => n.id === edge.from);
    const to = nodes.find((n) => n.id === edge.to);
    if (!from || !to) return [];
    let pts: [number, number][];
    if (edge.kind === "return") {
      if (b.c1 < a.c0) {
        // Back into an earlier lane: down the gap between them, into the target's far side.
        const lane = b.c1 + GAP_ACROSS / 2 + 6;
        pts = [
          [mid(a.m0, a.m1) + 10, a.c0],
          [mid(a.m0, a.m1) + 10, lane],
          [b.m1 - 14, lane],
          [b.m1 - 14, b.c1],
        ];
      } else {
        // Just past the far side of both cards, or round the whole drawing if a card is in the way.
        const am = down ? centreM(a) : a.m0 + 16;
        const bm = down ? centreM(b) : b.m1 - 16;
        const near = Math.max(a.c1, b.c1) + 14;
        const lane = blocked(near, am, bm, [a, b]) ? farC + 24 : near;
        pts = [
          [am, a.c1],
          [am, lane],
          [bm, lane],
          [bm, b.c1],
        ];
      }
    } else if (to.row > from.row && b.c0 < a.c1 && b.c1 > a.c0) {
      // On down the flow: from the bottom (or the outcome) to the top of the next card.
      const port = edge.branch ? sizes.ports[`${edge.from}:${edge.branch}`] : undefined;
      const startC =
        port !== undefined && down ? a.c0 + port : !down && edge.branch ? a.c1 - 16 : centreC(a);
      const startM = a.m1;
      const endC = centreC(b);
      const bend = b.m0 - 20;
      pts =
        Math.abs(startC - endC) < 1
          ? [
              [startM, startC],
              [b.m0, endC],
            ]
          : [
              [startM, startC],
              [bend, startC],
              [bend, endC],
              [b.m0, endC],
            ];
    } else {
      // Into the next lane: out of the near side, through the gap, into its far side.
      const gap = mid(a.c1, b.c0);
      pts = [
        [centreM(a), a.c1],
        [centreM(a), gap],
        [centreM(b), gap],
        [centreM(b), b.c0],
      ];
    }
    const points = simplify(pts.map(([m, c]) => xy(m, c)));
    return [
      {
        key: `${edge.from}-${edge.to}-${edge.branch ?? i}`,
        dashed: edge.kind === "return",
        d: roundedPath(points),
        head: arrowHead(points),
      },
    ];
  });

  // The Start pill sits before the first card, on its centre line.
  const first = nodes.find((n) => n.row === 0);
  const firstBox = first ? boxes.get(first.id) : undefined;
  const startC = firstBox ? centreC(firstBox) : PAD;
  const startM = PAD;
  const [startX, startY] = down ? [startC - startW / 2, startM] : [startM, startC - startH / 2];
  const startLine = firstBox
    ? [xy(startM + (down ? startH : startW), startC), xy(firstBox.m0, startC)]
    : null;

  const [width, height] = xy(farM + PAD, farC + PAD + 32);

  return (
    <section
      aria-label={label}
      data-slot="workflow-canvas"
      className={cn("relative", className)}
      style={{ width: width * zoom, height: height * zoom }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height, transform: `scale(${zoom})` }}
      >
        <svg
          aria-hidden="true"
          width={width}
          height={height}
          className="absolute inset-0 overflow-visible text-muted"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {startLine ? (
            <>
              <path d={roundedPath(startLine)} />
              <path d={arrowHead(startLine)} />
            </>
          ) : null}
          {lines.map((line) => (
            <g key={line.key} data-slot="workflow-edge" data-kind={line.dashed ? "return" : "next"}>
              <path d={line.d} strokeDasharray={line.dashed ? "4 4" : undefined} />
              <path d={line.head} />
            </g>
          ))}
        </svg>
        <span
          ref={startRef}
          className="absolute flex h-6 items-center rounded-full border border-separator bg-card px-2.5 text-xs text-muted"
          style={{ left: startX, top: startY }}
        >
          {startLabel}
        </span>
        <ol aria-label="Steps" className="contents">
          {nodes.map((node) => {
            const box = boxes.get(node.id);
            if (!box) return null;
            const [left, top] = xy(box.m0, box.c0);
            const isSelected = selected === node.id;
            return (
              <li
                key={node.id}
                ref={(el) => {
                  if (el) cards.current.set(node.id, el);
                  else cards.current.delete(node.id);
                }}
                data-slot="workflow-node"
                data-selected={isSelected ? "" : undefined}
                style={{ left, top, width: NODE_WIDTH }}
                className={cn(
                  "absolute overflow-hidden rounded-lg border border-separator bg-card",
                  "transition-[border-color,box-shadow] duration-100 motion-reduce:transition-none",
                  "data-selected:border-focus data-selected:shadow-[0_0_0_1px_var(--color-focus)]",
                )}
              >
                <div className="flex h-[calc(var(--spacing-control)+12px)] items-center gap-2 pr-2 pl-3">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect?.(node.id)}
                    className={cn(
                      "min-w-0 flex-1 truncate text-left text-sm font-medium",
                      // The whole card answers the click; the chips sit above it.
                      "after:absolute after:inset-0 after:rounded-lg",
                      "outline-none focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus",
                    )}
                  >
                    {node.title}
                  </button>
                  {node.end ? (
                    <span className="pointer-events-none relative flex shrink-0 items-center">
                      {node.end}
                    </span>
                  ) : null}
                </div>
                {detailed && node.detail ? (
                  <div className="-mt-1 px-3 pb-2.5">
                    <p className="line-clamp-2 text-xs text-muted">{node.detail}</p>
                  </div>
                ) : null}
                {node.gate ? (
                  <p
                    className={cn(
                      "flex h-[calc(var(--spacing-control)+8px)] items-center gap-1.5 border-t border-separator px-3 text-xs",
                      gateTones[node.gate.tone],
                      "[&_svg]:size-3.5 [&_svg]:shrink-0",
                    )}
                  >
                    {node.gate.icon}
                    {node.gate.label}
                  </p>
                ) : null}
                {node.branches ? (
                  <ul
                    aria-label="Outcomes"
                    className="flex h-control divide-x divide-separator border-t border-separator bg-hover"
                  >
                    {node.branches.map((branch) => (
                      <li
                        key={branch.id}
                        ref={(el) => {
                          const key = `${node.id}:${branch.id}`;
                          if (el) ports.current.set(key, el);
                          else ports.current.delete(key);
                        }}
                        className="flex flex-1 items-center justify-center truncate px-2 text-xs"
                      >
                        {branch.label}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
