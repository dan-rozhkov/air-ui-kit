import ELK, { type ElkNode } from "elkjs/lib/elk.bundled.js";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { AppMap, AppMapScreen, AppMapTone } from "@/catalog/app-map";
import { cn, focusRing } from "@/ui/cn";
import { ErrorIcon, MaximizeIcon, MinusIcon, PlayIcon, PlusIcon } from "@/ui/icons";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

// A map of the app under test: every screen the runs passed through as a thumbnail, the taps
// between screens as lines, and the app's areas as stepped regions behind the screens. ELK
// (elkjs) places the screens and routes the lines around them. The canvas pans by dragging or
// scrolling and zooms with Cmd/Ctrl + scroll, the + and - keys or the zoom strip.

// Map units, in CSS pixels at 100%. Thumbnails keep their screenshots' proportions: 600 × 1302
// for a phone, 1200 × 744 for a desktop browser.
interface NodeSize {
  width: number;
  height: number;
}
const NODE: Record<AppMap["platform"], NodeSize> = {
  ios: { width: 160, height: Math.round((160 * 1302) / 600) },
  web: { width: 320, height: Math.round((320 * 744) / 1200) },
};
const LABEL_HEIGHT = 24;
const PAD = 112;
const DIRECTION: Record<AppMap["platform"], "RIGHT" | "DOWN"> = { ios: "DOWN", web: "RIGHT" };
// Room left of the entry screen for the Start marker and its line.
const START_SPACE = 136;
const CELL = 24;
const START_HEIGHT = 36;
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 1.6;
/** The least zoom the map opens at and shows a selected screen at: labels stay readable. */
const READABLE_ZOOM = 0.9;

/** Classes of an area, written out so Tailwind finds them: the chart series colours. */
export const AREA_TONE: Record<AppMapTone, { dot: string; fill: string; stroke: string }> = {
  blue: { dot: "bg-chart-1", fill: "fill-chart-1/10", stroke: "stroke-chart-1/50" },
  orange: { dot: "bg-chart-2", fill: "fill-chart-2/10", stroke: "stroke-chart-2/50" },
  teal: { dot: "bg-chart-3", fill: "fill-chart-3/10", stroke: "stroke-chart-3/50" },
  grey: { dot: "bg-muted", fill: "fill-muted/10", stroke: "stroke-muted/40" },
};

/** An area's colour swatch, beside its name in the legend or a screen's title. */
export function AreaDot({ tone }: { tone: AppMapTone }) {
  return (
    <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", AREA_TONE[tone].dot)} />
  );
}

/** Top-left corner of a screen's thumbnail; its label sits LABEL_HEIGHT above. */
interface Box {
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

interface Edge {
  key: string;
  a: AppMapScreen;
  b: AppMapScreen;
  count: number;
  d: string;
  start: Point;
  end: Point;
}

interface Graph {
  boxes: Map<string, Box>;
  edges: Edge[];
  width: number;
  height: number;
}

/** Distance from a point to a screen's thumbnail and label. */
function distance(px: number, py: number, box: Box, node: NodeSize) {
  const dx = Math.max(box.x - px, 0, px - (box.x + node.width));
  const dy = Math.max(box.y - LABEL_HEIGHT - py, 0, py - (box.y + node.height));
  return Math.hypot(dx, dy);
}

const elk = new ELK();

// Layered from the entry onwards: left to right for wide desktop screenshots, top to bottom for
// tall phone ones, so a layer of several screens stays compact. The graph is flat: an area is
// not a block of layers (Origin's Forecast area holds screens before and after its setup), so
// areas are drawn afterwards from where their screens land. Screens go in area by area and ELK
// keeps that order within a layer, which keeps an area's screens together. The gap between
// screens leaves room for the label above a thumbnail.
const LAYOUT_OPTIONS = {
  "elk.algorithm": "layered",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.spacing.nodeNode": "72",
  "elk.layered.spacing.nodeNodeBetweenLayers": "120",
  "elk.spacing.edgeNode": "24",
  "elk.spacing.edgeEdge": "12",
  "elk.layered.spacing.edgeNodeBetweenLayers": "24",
  "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
  "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
};

/** An orthogonal route through ELK's bend points, with rounded corners. */
function routePath([first, ...rest]: Point[]) {
  if (!first) return "";
  const radius = 12;
  const towards = (from: Point, to: Point) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  };
  let d = `M${first.x} ${first.y}`;
  let prev = first;
  rest.forEach((at, i) => {
    const next = rest[i + 1];
    if (!next) {
      d += `L${at.x} ${at.y}`;
      return;
    }
    const r = Math.min(
      radius,
      Math.hypot(at.x - prev.x, at.y - prev.y) / 2,
      Math.hypot(next.x - at.x, next.y - at.y) / 2,
    );
    const inward = towards(at, prev);
    const outward = towards(at, next);
    d += `L${at.x + inward.x * r} ${at.y + inward.y * r}Q${at.x} ${at.y} ${at.x + outward.x * r} ${at.y + outward.y * r}`;
    prev = at;
  });
  return d;
}

/** Places the screens and routes the taps between them with ELK. */
async function layoutMap(map: AppMap): Promise<Graph> {
  const node = NODE[map.platform];
  const byId = new Map(map.screens.map((screen) => [screen.id, screen]));
  // One line per pair of screens, pointing the way the runs went more often.
  const pairs = new Map<string, { a: AppMapScreen; b: AppMapScreen; count: number; ab: number }>();
  for (const transition of map.transitions) {
    const from = byId.get(transition.from);
    const to = byId.get(transition.to);
    if (!from || !to)
      throw new Error(`Transition ${transition.from} → ${transition.to} has no screen`);
    const [a, b] = from.id < to.id ? [from, to] : [to, from];
    const key = `${a.id}|${b.id}`;
    const pair = pairs.get(key) ?? { a, b, count: 0, ab: 0 };
    pair.count += transition.count;
    pair.ab += from === a ? transition.count : -transition.count;
    pairs.set(key, pair);
  }
  const areaOrder = new Map(map.areas.map((area, index) => [area.id, index]));
  const screens = [...map.screens].sort(
    (x, y) => (areaOrder.get(x.area) ?? 0) - (areaOrder.get(y.area) ?? 0),
  );
  const direction = DIRECTION[map.platform];
  // Top to bottom, lines enter a screen from above: the label is part of the node, so a line
  // ends on the label's top instead of crossing it.
  const label = direction === "DOWN" ? LABEL_HEIGHT : 0;
  // Typed as ElkNode: elk.layout infers its result from its argument, which has no positions.
  const input: ElkNode = {
    id: "root",
    layoutOptions: { ...LAYOUT_OPTIONS, "elk.direction": direction },
    children: screens.map((screen) => ({
      id: screen.id,
      width: node.width,
      height: node.height + label,
      layoutOptions:
        screen.id === map.entry ? { "elk.layered.layering.layerConstraint": "FIRST" } : undefined,
    })),
    edges: [...pairs.entries()].map(([key, { a, b, ab }]) => ({
      id: key,
      sources: [ab >= 0 ? a.id : b.id],
      targets: [ab >= 0 ? b.id : a.id],
    })),
  };
  const laid = await elk.layout(input);

  const origin = { x: PAD + START_SPACE, y: PAD };
  const boxes = new Map<string, Box>(
    (laid.children ?? []).map((screen) => [
      screen.id,
      { x: origin.x + (screen.x ?? 0), y: origin.y + (screen.y ?? 0) + label },
    ]),
  );
  const edges = (laid.edges ?? []).map((edge) => {
    const pair = pairs.get(edge.id);
    const section = edge.sections?.[0];
    if (!pair || !section) throw new Error(`ELK returned no route for ${edge.id}`);
    const points = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint].map(
      (point) => ({ x: point.x + origin.x, y: point.y + origin.y }),
    );
    const start = points[0];
    const end = points.at(-1);
    if (!start || !end) throw new Error(`ELK returned an empty route for ${edge.id}`);
    return {
      key: edge.id,
      a: pair.a,
      b: pair.b,
      count: pair.count,
      d: routePath(points),
      start,
      end,
    };
  });
  return {
    boxes,
    edges,
    width: origin.x + (laid.width ?? 0) + PAD,
    height: origin.y + (laid.height ?? 0) + PAD,
  };
}

// A fixed pseudo-random 0–2 per cell, so region edges step irregularly but never move.
const noise = (i: number, j: number) => (((i * 73856093) ^ (j * 19349663)) >>> 0) % 3;

/** Each area's cells: a cell belongs to the area of the nearest screen within reach. */
function regions(map: AppMap, graph: Graph, node: NodeSize) {
  const columns = Math.ceil(graph.width / CELL);
  const rows = Math.ceil(graph.height / CELL);
  const owner: (string | null)[] = new Array(columns * rows).fill(null);
  const boxes = map.screens.map((screen) => {
    const box = graph.boxes.get(screen.id);
    if (!box) throw new Error(`No position for ${screen.id}`);
    return { area: screen.area, box };
  });
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const cx = (i + 0.5) * CELL;
      const cy = (j + 0.5) * CELL;
      let best: { area: string; d: number } | null = null;
      for (const { area, box } of boxes) {
        const d = distance(cx, cy, box, node);
        if (best === null || d < best.d) best = { area, d };
      }
      if (best && best.d <= 64 + noise(i, j) * 14) owner[j * columns + i] = best.area;
    }
  const at = (i: number, j: number) =>
    i < 0 || j < 0 || i >= columns || j >= rows ? null : (owner[j * columns + i] ?? null);
  // The noise leaves single-cell holes, islands and notches between areas: a cell takes the
  // area most of its four neighbours have, until nothing changes.
  for (let changed = true; changed;) {
    changed = false;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < columns; i++) {
        const tally = new Map<string | null, number>();
        for (const [di, dj] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const area = at(i + di, j + dj);
          tally.set(area, (tally.get(area) ?? 0) + 1);
        }
        const own = at(i, j);
        for (const [area, count] of tally)
          if (area !== own && count >= 3) {
            owner[j * columns + i] = area;
            changed = true;
          }
      }
  }
  const paths = new Map<string, { fill: string; outline: string }>();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const area = at(i, j);
      if (area === null) continue;
      const path = paths.get(area) ?? { fill: "", outline: "" };
      const x = i * CELL;
      const y = j * CELL;
      path.fill += `M${x} ${y}h${CELL}v${CELL}h${-CELL}z`;
      if (at(i, j - 1) !== area) path.outline += `M${x} ${y}h${CELL}`;
      if (at(i, j + 1) !== area) path.outline += `M${x} ${y + CELL}h${CELL}`;
      if (at(i - 1, j) !== area) path.outline += `M${x} ${y}v${CELL}`;
      if (at(i + 1, j) !== area) path.outline += `M${x + CELL} ${y}v${CELL}`;
      paths.set(area, path);
    }
  return [...paths.entries()];
}

interface View {
  x: number;
  y: number;
  k: number;
}

export function AppMapCanvas({
  map,
  selectedId,
  onSelect,
  rightInset,
  topInset,
  children,
}: {
  map: AppMap;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Width the screen panel covers on the right, so a selected screen centres beside it. */
  rightInset: number;
  /** Height the toolbar covers on top, kept clear when the map fits. */
  topInset: number;
  /** Overlays above the canvas, such as the toolbar. */
  children?: ReactNode;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  // What the view shows, framed again when the canvas resizes: a screen or the whole map.
  // Nothing once the user moves or zooms the map.
  const framing = useRef<{ id: string } | "fit" | null>({ id: selectedId ?? map.entry });
  // Only fitting and centring a selected screen glide: direct input follows the pointer at once,
  // in step with the dot grid and the line widths, which are not animated.
  const [animate, setAnimate] = useState(false);
  const moved = useCallback(() => {
    framing.current = null;
    setAnimate(false);
  }, []);

  const node = NODE[map.platform];
  const byId = useMemo(() => new Map(map.screens.map((screen) => [screen.id, screen])), [map]);
  const toneOf = useMemo(() => new Map(map.areas.map((area) => [area.id, area.tone])), [map]);
  const tone = (area: string) => {
    const found = toneOf.get(area);
    if (!found) throw new Error(`No area ${area}`);
    return AREA_TONE[found];
  };
  // ELK lays out asynchronously; the map draws once its layout is in.
  const [graph, setGraph] = useState<Graph | null>(null);
  const [layoutError, setLayoutError] = useState<unknown>(null);
  if (layoutError !== null) throw layoutError;
  // The canvas is keyed by its app, so a new map mounts a new canvas with no layout yet.
  useEffect(() => {
    let current = true;
    layoutMap(map).then(
      (laid) => {
        if (current) setGraph(laid);
      },
      (error: unknown) => {
        if (current) setLayoutError(error);
      },
    );
    return () => {
      current = false;
    };
  }, [map]);
  const width = graph?.width ?? 0;
  const height = graph?.height ?? 0;
  const areaPaths = useMemo(() => (graph ? regions(map, graph, node) : []), [map, graph, node]);
  const edges = graph?.edges ?? [];
  const boxOf = (screen: AppMapScreen) => {
    const box = graph?.boxes.get(screen.id);
    if (!box) throw new Error(`No position for ${screen.id}`);
    return box;
  };
  const entry = byId.get(map.entry);
  const entryBox = entry && graph ? boxOf(entry) : null;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: canvas.clientWidth, height: canvas.clientHeight }),
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const fit = useCallback(() => {
    if (size.width === 0 || graph === null) return;
    const free = { width: size.width - rightInset, height: size.height - topInset };
    const k = Math.min(Math.max(Math.min(free.width / width, free.height / height), MIN_ZOOM), 1);
    setAnimate(true);
    setView({
      k,
      x: (free.width - width * k) / 2,
      y: topInset + (free.height - height * k) / 2,
    });
  }, [size, width, height, rightInset, topInset, graph]);

  /** The map around a screen at a readable zoom, without empty room past the map's edges. */
  const around = useCallback(
    (id: string, k: number): View | null => {
      const box = graph?.boxes.get(id);
      if (!box || size.width === 0) return null;
      const free = { width: size.width - rightInset, height: size.height - topInset };
      const place = (centre: number, room: number, length: number) =>
        length <= room
          ? (room - length) / 2
          : Math.min(0, Math.max(room - length, room / 2 - centre));
      return {
        k,
        x: place((box.x + node.width / 2) * k, free.width, width * k),
        y:
          topInset +
          place((box.y + node.height / 2 - LABEL_HEIGHT / 2) * k, free.height, height * k),
      };
    },
    [graph, size, rightInset, topInset, width, height, node],
  );

  // The whole map at once would shrink its labels to a few pixels, so it opens on the screen
  // selected first, or on the entry; Fit the map shows the rest. A newly selected screen is
  // framed the same way.
  const lastSelected = useRef(selectedId);
  useEffect(() => {
    if (selectedId !== null && selectedId !== lastSelected.current)
      framing.current = { id: selectedId };
    lastSelected.current = selectedId;
    const target = framing.current;
    if (target === "fit") fit();
    else if (target !== null) {
      setAnimate(true);
      setView((current) => around(target.id, Math.max(current?.k ?? 0, READABLE_ZOOM)) ?? current);
    }
  }, [selectedId, fit, around]);

  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      moved();
      setView((current) => {
        if (current === null) return current;
        const k = Math.min(Math.max(current.k * factor, MIN_ZOOM), MAX_ZOOM);
        return {
          k,
          x: px - ((px - current.x) * k) / current.k,
          y: py - ((py - current.y) * k) / current.k,
        };
      });
    },
    [moved],
  );
  const zoomCentre = (factor: number) => zoomAt(factor, size.width / 2, size.height / 2);

  // React's wheel listener is passive, and the page must not scroll or zoom under the map.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey)
        zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX - rect.left, event.clientY - rect.top);
      else {
        moved();
        setView(
          (current) =>
            current && { ...current, x: current.x - event.deltaX, y: current.y - event.deltaY },
        );
      }
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [zoomAt, moved]);

  // A thumbnail reached by Tab may sit off the visible canvas: bring it to the middle.
  const reveal = (id: string) => {
    const box = graph?.boxes.get(id);
    if (!box || view === null) return;
    const left = view.x + box.x * view.k;
    const top = view.y + (box.y - LABEL_HEIGHT) * view.k;
    const right = view.x + (box.x + node.width) * view.k;
    const bottom = view.y + (box.y + node.height) * view.k;
    if (left >= 0 && top >= 0 && right <= size.width - rightInset && bottom <= size.height) return;
    moved();
    setAnimate(true);
    setView({
      k: view.k,
      x: (size.width - rightInset) / 2 - (box.x + node.width / 2) * view.k,
      y: size.height / 2 - (box.y + node.height / 2 - LABEL_HEIGHT / 2) * view.k,
    });
  };

  const refit = () => {
    framing.current = "fit";
    fit();
  };

  const v = view ?? { x: 0, y: 0, k: 1 };
  return (
    // A custom pan and zoom surface: it takes focus and handles the arrow, plus, minus and 0
    // keys and the pointer itself. jsx-a11y counts the application role as non-interactive.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={canvasRef}
      role="application"
      aria-roledescription="map"
      aria-label={`Map of ${map.app}: drag or scroll to move, plus and minus to zoom, 0 to fit`}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        // overflow-clip, not hidden: a hidden box still scrolls to show a focused thumbnail,
        // which would slide the toolbar and the grid out from under the pan and zoom.
        // The dot grid is fixed: it neither moves nor resizes when the map pans or zooms.
        "relative min-h-0 flex-1 touch-none overflow-clip select-none",
        "bg-[radial-gradient(circle,var(--color-border)_0.5px,transparent_0.75px)] bg-size-[16px_16px]",
        focusRing,
        "focus-visible:-outline-offset-2",
        dragging ? "cursor-grabbing" : "cursor-grab",
      )}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const step = 48;
        const pan: Record<string, [number, number]> = {
          ArrowLeft: [step, 0],
          ArrowRight: [-step, 0],
          ArrowUp: [0, step],
          ArrowDown: [0, -step],
        };
        const delta = pan[event.key];
        if (event.key === "+" || event.key === "=") zoomCentre(1.2);
        else if (event.key === "-") zoomCentre(1 / 1.2);
        else if (event.key === "0") refit();
        else if (delta) {
          const [dx, dy] = delta;
          moved();
          setView((current) => current && { ...current, x: current.x + dx, y: current.y + dy });
        } else return;
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        // React bubbles events from portals, such as the toolbar's select list, through here.
        if (
          event.button !== 0 ||
          !event.currentTarget.contains(event.target as Node) ||
          (event.target as Element).closest("button, [data-map-overlay]")
        )
          return;
        drag.current = { x: event.clientX, y: event.clientY, view: v, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start === null) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (!start.moved && Math.hypot(dx, dy) < 4) return;
        start.moved = true;
        moved();
        setDragging(true);
        setView({ ...start.view, x: start.view.x + dx, y: start.view.y + dy });
      }}
      onPointerUp={() => {
        if (drag.current && !drag.current.moved) onSelect(null);
        drag.current = null;
        setDragging(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDragging(false);
      }}
    >
      {/* Before the map in the DOM, so Tab reaches the controls first. */}
      {children}
      <Toolbar
        aria-label="Zoom"
        data-map-overlay
        className="absolute bottom-3 left-3 z-10 rounded-md border border-popup-border bg-popup p-0.5 shadow-md"
      >
        <Tooltip content="Zoom out">
          <ToolbarButton aria-label="Zoom out" onClick={() => zoomCentre(1 / 1.2)}>
            <MinusIcon />
          </ToolbarButton>
        </Tooltip>
        <output
          aria-label="Zoom level"
          className="w-10 text-center text-xs text-muted tabular-nums"
        >
          {Math.round(v.k * 100)}%
        </output>
        <Tooltip content="Zoom in">
          <ToolbarButton aria-label="Zoom in" onClick={() => zoomCentre(1.2)}>
            <PlusIcon />
          </ToolbarButton>
        </Tooltip>
        <Tooltip content="Fit the map">
          <ToolbarButton aria-label="Fit the map" onClick={refit}>
            <MaximizeIcon />
          </ToolbarButton>
        </Tooltip>
      </Toolbar>
      <div
        className={cn(
          "absolute top-0 left-0 origin-top-left",
          animate && "transition-transform duration-300 ease-out motion-reduce:transition-none",
        )}
        style={{ width, height, transform: `translate(${v.x}px, ${v.y}px) scale(${v.k})` }}
      >
        <svg
          aria-hidden
          width={width}
          height={height}
          className="absolute inset-0 overflow-visible"
        >
          {areaPaths.map(([area, path]) => (
            <g key={area}>
              <path d={path.fill} className={tone(area).fill} shapeRendering="crispEdges" />
              <path
                d={path.outline}
                className={cn("fill-none", tone(area).stroke)}
                // non-scaling-stroke ignores the CSS scale of the layer, so divide by it here.
                strokeWidth={1.5 / v.k}
                shapeRendering="crispEdges"
              />
            </g>
          ))}
          {edges.map((edge) => {
            const active =
              selectedId !== null && (edge.a.id === selectedId || edge.b.id === selectedId);
            return (
              <g
                key={edge.key}
                className={cn(
                  "transition-colors",
                  active ? "fill-focus stroke-focus" : "fill-muted stroke-muted/80",
                )}
              >
                {/* Lines keep their width on screen, or they fade when the whole map shows. */}
                <path d={edge.d} className="fill-none" strokeWidth={(active ? 2 : 1.5) / v.k} />
                {[edge.start, edge.end].map((at, i) => (
                  <circle
                    key={i}
                    cx={at.x}
                    cy={at.y}
                    r={Math.min(3 / v.k, 5)}
                    className="stroke-none"
                  />
                ))}
              </g>
            );
          })}
          {entryBox && (
            <path
              d={`M${entryBox.x - START_SPACE / 2} ${entryBox.y + node.height / 2}H${entryBox.x}`}
              className="fill-none stroke-muted/80"
              strokeWidth={1.5 / v.k}
            />
          )}
        </svg>
        {entryBox && (
          <p
            className="absolute flex items-center gap-1.5 rounded-md border border-popup-border bg-popup px-2.5 text-sm shadow-sm"
            style={{
              // Anchored by its right edge, where the line to the entry screen starts.
              right: width - entryBox.x + START_SPACE / 2,
              top: entryBox.y + node.height / 2 - START_HEIGHT / 2,
              height: START_HEIGHT,
            }}
          >
            <PlayIcon className="shrink-0 text-muted" />
            Start
          </p>
        )}
        {graph &&
          map.screens.map((screen) => {
            const box = boxOf(screen);
            const area = map.areas.find((candidate) => candidate.id === screen.area)?.name;
            const selected = screen.id === selectedId;
            return (
              <button
                key={screen.id}
                type="button"
                aria-pressed={selected}
                aria-label={`${screen.name}, ${area}${screen.bugs.length ? `, ${screen.bugs.length} ${screen.bugs.length === 1 ? "bug" : "bugs"}` : ""}`}
                onClick={() => onSelect(screen.id)}
                // A press focuses too, and a map that moves under it would lose the click.
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) reveal(screen.id);
                }}
                className="group absolute flex flex-col items-center outline-none"
                style={{ left: box.x, top: box.y - LABEL_HEIGHT, width: node.width }}
              >
                <span className="flex h-6 w-full items-center justify-center gap-1 pb-1.5 text-xs">
                  {screen.bugs.length > 0 && <ErrorIcon className="size-3.5 shrink-0 text-error" />}
                  <span
                    className={cn("truncate", selected ? "font-medium text-fg" : "text-muted")}
                    title={screen.name}
                  >
                    {screen.name}
                  </span>
                </span>
                <span
                  className={cn(
                    "relative block w-full overflow-hidden border border-separator bg-card shadow-sm transition-shadow motion-reduce:transition-none",
                    map.platform === "ios" ? "rounded-xl" : "rounded-lg",
                    "group-hover:shadow-md group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus group-focus-visible:outline-solid",
                    selected && "ring-2 ring-focus ring-offset-2 ring-offset-panel",
                  )}
                  style={{ height: node.height }}
                >
                  <img
                    src={screen.captures[0]}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 size-full object-cover object-top"
                  />
                </span>
              </button>
            );
          })}
      </div>
    </div>
  );
}
