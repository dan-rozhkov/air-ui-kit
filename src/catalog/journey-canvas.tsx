import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Journey, JourneyScreen } from "@/catalog/journey";
import {
  CHIP,
  LABEL,
  type LaidLink,
  type JourneyLayout,
  layoutJourney,
  type Point,
  type Rect,
} from "@/catalog/journey-layout";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  MaximizeIcon,
  MinusIcon,
  PlusIcon,
} from "@/ui/icons";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";
import { Tree, type TreeNode } from "@/ui/tree";

// A journey on a pan and zoom canvas: each screen of the flow as a thumbnail with its title
// and what it shows, the decisions between them, lines with the event that leads on, and
// a step's states in a group under it. journey-layout.ts places it all. Drag or scroll to move, Cmd/Ctrl + scroll or + and -
// to zoom, 0 to fit. A thumbnail opens the screen near full size, with every screen listed
// beside it and Prev and Next under it.

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 1.6;
/** The least zoom the journey opens at: titles and captions stay readable. */
const READABLE_ZOOM = 0.9;
/** The least size of a button's hit area on screen, at any zoom. */
const HIT_AREA = 24;

interface View {
  x: number;
  y: number;
  k: number;
}

/** How far a line stops before what it points at, so the head doesn't touch it. */
const HEAD_GAP = 10;

/** The points with the last one pulled back by the gap, or by half of a very short last leg. */
function stopShort(points: Point[]): Point[] {
  const end = points.at(-1);
  const prev = points.at(-2);
  if (!end || !prev) return points;
  const length = Math.hypot(end[0] - prev[0], end[1] - prev[1]);
  const t = length ? Math.min(HEAD_GAP / length, 0.5) : 0;
  return [
    ...points.slice(0, -1),
    [end[0] + (prev[0] - end[0]) * t, end[1] + (prev[1] - end[1]) * t],
  ];
}

/** An orthogonal line with rounded corners through its points. */
function linePath(points: Point[]) {
  const [first, ...rest] = points;
  if (!first) return "";
  const radius = 12;
  let d = `M${first[0]} ${first[1]}`;
  let prev = first;
  rest.forEach((point, i) => {
    const next = rest[i + 1];
    if (!next) {
      d += `L${point[0]} ${point[1]}`;
      return;
    }
    const r = Math.min(
      radius,
      Math.hypot(point[0] - prev[0], point[1] - prev[1]) / 2,
      Math.hypot(next[0] - point[0], next[1] - point[1]) / 2,
    );
    const unit = (a: [number, number], b: [number, number]) => {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / length, (b[1] - a[1]) / length] as const;
    };
    const [ix, iy] = unit(point, prev);
    const [ox, oy] = unit(point, next);
    d += `L${point[0] + ix * r} ${point[1] + iy * r}Q${point[0]} ${point[1]} ${point[0] + ox * r} ${point[1] + oy * r}`;
    prev = point;
  });
  return d;
}

/** Opacity is apart from the colour: on the path it fades line, dot and head as one shape. */
const tones = {
  flow: { line: "text-fg", fade: "opacity-45", label: "text-muted" },
  state: { line: "text-link", fade: "opacity-75", label: "text-link" },
} as const;

/**
 * Lines with a dot where they start and a head where they end. The map scales, the lines
 * don't: their width and dashes are screen pixels at every zoom.
 */
function Lines({ items, tone }: { items: LaidLink[]; tone: "flow" | "state" }) {
  return (
    <g className={cn(tones[tone].line, "fill-current stroke-current")}>
      {items.map((link) => (
        <path
          key={link.id}
          d={linePath(stopShort(link.points))}
          className={tones[tone].fade}
          fill="none"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          strokeWidth={1.5}
          strokeDasharray={tone === "state" ? "3 3" : undefined}
          markerStart={`url(#journey-dot-${tone})`}
          markerEnd={`url(#journey-head-${tone})`}
        />
      ))}
    </g>
  );
}

/** The heads and dots both kinds of line use, sized for the zoom. */
function LineMarkers({ k }: { k: number }) {
  const size = 9 / Math.max(k, 0.2);
  return (
    <defs>
      {(["flow", "state"] as const).map((tone) => (
        <g key={tone}>
          {/* Drawn in canvas units. The line ends inside the head, so its end doesn't blunt the tip. */}
          <marker
            id={`journey-head-${tone}`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="8"
            markerHeight="8"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            <path d="M1 1L9 5L1 9Z" className={cn(tones[tone].line, "fill-current stroke-none")} />
          </marker>
          <marker
            id={`journey-dot-${tone}`}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth={size * 0.6}
            markerHeight={size * 0.6}
            markerUnits="userSpaceOnUse"
          >
            <circle cx="5" cy="5" r="3.5" className={cn(tones[tone].line, "fill-current")} />
          </marker>
        </g>
      ))}
    </defs>
  );
}

function LineLabels({ items, tone }: { items: LaidLink[]; tone: "flow" | "state" }) {
  return items.map((link) =>
    link.label && link.at ? (
      <span
        key={link.id}
        aria-hidden="true"
        className={cn(
          "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-separator bg-panel px-2 text-xs leading-5 whitespace-nowrap",
          tones[tone].label,
        )}
        style={{ left: link.at[0], top: link.at[1] }}
      >
        {link.label}
      </span>
    ) : null,
  );
}

/** Round corners: a phone's for a tall screenshot, a window's for a wide one. */
const cornerOf = ({ size }: JourneyScreen, width: number) =>
  width * (size.width > size.height ? 0.02 : 0.075);

/** A screenshot at a given width. */
function Shot({ screen, width }: { screen: JourneyScreen; width: number }) {
  const height = (width * screen.size.height) / screen.size.width;
  return (
    <img
      src={screen.image}
      alt=""
      draggable={false}
      width={width}
      height={height}
      className="block bg-white object-cover"
      style={{ width, height, borderRadius: cornerOf(screen, width) }}
    />
  );
}

function Thumbnail({
  screen,
  place,
  onOpen,
}: {
  screen: JourneyScreen;
  place: Rect;
  onOpen: (id: string) => void;
}) {
  // The button lies over the thumbnail: a screen's own buttons can't sit inside a button.
  return (
    <div
      className="group absolute grid"
      style={{ left: place.x, top: place.y, width: place.width }}
    >
      <span className="grid content-start" style={{ height: LABEL }}>
        <span className="truncate text-sm font-semibold">{screen.title}</span>
        <span className="truncate text-xs text-muted">{screen.caption}</span>
      </span>
      <span
        className={cn(
          "block shadow-lg ring-1 ring-popup-border transition-shadow motion-reduce:transition-none",
          "group-hover:ring-2 group-hover:ring-muted/70",
          "group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-2 group-has-[:focus-visible]:outline-focus group-has-[:focus-visible]:outline-solid",
        )}
        style={{ borderRadius: cornerOf(screen, place.width) }}
      >
        <Shot screen={screen} width={place.width} />
      </span>
      <button
        type="button"
        aria-label={`${screen.title}, ${screen.caption}`}
        title={`${screen.title}, ${screen.caption}`}
        onClick={() => onOpen(screen.id)}
        className="absolute inset-0 cursor-pointer outline-none"
      />
    </div>
  );
}

/** Where the journey starts: a pill. */
function StartNode({ label, place }: { label: string; place: Rect }) {
  return (
    <div
      className="absolute grid place-items-center rounded-full border border-border bg-panel text-sm"
      style={{ left: place.x, top: place.y, width: place.width, height: place.height }}
    >
      {label}
    </div>
  );
}

/** A decision: a hexagon with its question in the middle. */
function DecisionNode({ label, place }: { label: string; place: Rect }) {
  const { x, y, width: w, height: h } = place;
  const inset = 16;
  return (
    <div
      className="absolute grid place-items-center text-center text-sm"
      style={{ left: x, top: y, width: w, height: h }}
    >
      <svg aria-hidden="true" width={w} height={h} className="absolute inset-0 overflow-visible">
        <path
          d={`M${inset} 0.5H${w - inset}L${w - 0.5} ${h / 2}L${w - inset} ${h - 0.5}H${inset}L0.5 ${h / 2}Z`}
          className="fill-panel stroke-border"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="relative w-24 leading-tight">{label}</span>
    </div>
  );
}

/** Every screen in review order: each step, then its states. */
type ReviewItem = { screen: JourneyScreen; depth: 0 | 1 };

function reviewOrderOf(journey: Journey, layout: JourneyLayout): ReviewItem[] {
  return layout.nodes.flatMap(({ id }) => {
    const step = journey.nodes.find((node) => node.id === id);
    if (step?.kind !== "screen") return [];
    const states = journey.groups.find((group) => group.parent === id)?.states ?? [];
    return [
      { screen: step, depth: 0 as const },
      ...states.map((screen) => ({ screen, depth: 1 as const })),
    ];
  });
}

const statesLabel = (count: number) => (count === 1 ? "1 state" : `${count} states`);

/** Give it a new `key` when it should show another journey: the view and the folds start over. */
export function JourneyCanvas({ journey, actions }: { journey: Journey; actions?: ReactNode }) {
  const layout = useMemo(() => layoutJourney(journey), [journey]);
  const reviewOrder = useMemo(() => reviewOrderOf(journey, layout), [journey, layout]);
  const { bounds, links } = layout;
  const groups = journey.groups.map((group) => {
    const place = layout.groups.find((each) => each.id === group.id);
    if (!place) throw new Error(`No place for group ${group.id}`);
    return { ...group, place };
  });
  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<View | null>(null);
  const [animate, setAnimate] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; view: View; moved: boolean } | null>(null);
  // What a resize of the canvas frames again: the opening view or the whole journey. Nothing
  // once the user moves or zooms it.
  const framing = useRef<"start" | "fit" | null>("start");
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(groups.map((group) => [group.id, true])),
  );
  const [detail, setDetail] = useState<string | null>(null);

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
    if (size.width === 0) return;
    const k = Math.min(size.width / bounds.width, size.height / bounds.height, 1);
    setAnimate(true);
    setView({
      k,
      x: (size.width - bounds.width * k) / 2 - bounds.x * k,
      y: (size.height - bounds.height * k) / 2 - bounds.y * k,
    });
  }, [size, bounds]);

  // The whole journey at once would shrink its titles to a few pixels, so it opens on its
  // start, in the top left corner; Fit the journey shows the rest.
  useEffect(() => {
    if (size.width === 0 || framing.current === null) return;
    const k = READABLE_ZOOM;
    const spare = { x: size.width - bounds.width * k, y: size.height - bounds.height * k };
    if (framing.current === "fit" || (spare.x >= 0 && spare.y >= 0)) fit();
    else
      setView({
        k,
        x: Math.max(spare.x / 2, 0) - bounds.x * k,
        y: Math.max(spare.y / 2, 0) - bounds.y * k,
      });
  }, [fit, size, bounds]);

  const moved = useCallback(() => {
    framing.current = null;
    setAnimate(false);
  }, []);

  const zoomAt = useCallback((factor: number, px: number, py: number, glide = false) => {
    framing.current = null;
    setAnimate(glide);
    setView((current) => {
      if (current === null) return current;
      const k = Math.min(Math.max(current.k * factor, MIN_ZOOM), MAX_ZOOM);
      return {
        k,
        x: px - ((px - current.x) * k) / current.k,
        y: py - ((py - current.y) * k) / current.k,
      };
    });
  }, []);
  const zoomCentre = (factor: number) => zoomAt(factor, size.width / 2, size.height / 2, true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element).closest("[data-map-overlay]")) return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey)
        zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX - rect.left, event.clientY - rect.top);
      else {
        moved();
        setView((c) => c && { ...c, x: c.x - event.deltaX, y: c.y - event.deltaY });
      }
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [zoomAt, moved]);

  const refit = () => {
    framing.current = "fit";
    fit();
  };

  /** Centres a map point, for the minimap. */
  const centreOn = (mx: number, my: number) => {
    moved();
    setView((c) => c && { ...c, x: size.width / 2 - mx * c.k, y: size.height / 2 - my * c.k });
  };

  /** Brings a button reached by Tab into view when it sits off the visible canvas. */
  const reveal = (target: HTMLElement, layer: HTMLElement) => {
    // A press focuses too, and a canvas that moves under it would lose the click.
    if (view === null || !target.matches(":focus-visible")) return;
    // Its place on the map: on screen it may still be gliding to the last one.
    let left = 0;
    let top = 0;
    for (let el: Element | null = target; el instanceof HTMLElement && el !== layer;) {
      left += el.offsetLeft;
      top += el.offsetTop;
      el = el.offsetParent;
    }
    const { x, y, k } = view;
    const { offsetWidth: width, offsetHeight: height } = target;
    if (
      x + left * k >= 0 &&
      y + top * k >= 0 &&
      x + (left + width) * k <= size.width &&
      y + (top + height) * k <= size.height
    )
      return;
    centreOn(left + width / 2, top + height / 2);
    setAnimate(true);
  };

  const v = view ?? { x: 0, y: 0, k: 1 };
  const openGroups = groups.filter((group) => open[group.id]);
  const stateLinks = openGroups.flatMap((group) => group.place.links);

  return (
    <div className="relative flex min-h-0 flex-1">
      {/* A custom pan and zoom surface: it takes focus and handles keys and the pointer. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={canvasRef}
        role="application"
        aria-roledescription="canvas"
        aria-label={`${journey.name} journey: drag or scroll to move, plus and minus to zoom, 0 to fit`}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        inert={detail !== null}
        className={cn(
          "relative min-h-0 flex-1 touch-none overflow-clip select-none",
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
            moved();
            setView((c) => c && { ...c, x: c.x + delta[0], y: c.y + delta[1] });
          } else return;
          event.preventDefault();
        }}
        onPointerDown={(event) => {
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
          drag.current = null;
          setDragging(false);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
      >
        <div
          className={cn(
            "absolute top-0 left-0 origin-top-left",
            animate && "transition-transform duration-300 ease-out motion-reduce:transition-none",
          )}
          style={
            {
              transform: `translate(${v.x}px, ${v.y}px) scale(${v.k})`,
              "--hit-area": `${HIT_AREA / v.k}px`,
            } as CSSProperties
          }
          onFocus={(event) => reveal(event.target, event.currentTarget)}
        >
          {openGroups.map((group) => {
            const box = group.place;
            return (
              <section
                key={group.id}
                aria-label={group.title}
                className="absolute rounded-xl border border-separator bg-card"
                style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
              >
                <h3 className="absolute top-4 left-6 flex items-baseline gap-2 text-sm font-semibold">
                  {group.title}
                  <span className="text-xs font-normal text-muted">
                    {statesLabel(group.states.length)}
                  </span>
                </h3>
                <Tooltip content="Hide states">
                  <button
                    type="button"
                    aria-label={`Hide ${group.title}`}
                    onClick={() => setOpen((all) => ({ ...all, [group.id]: false }))}
                    className={cn(
                      "absolute top-3 right-3 grid size-control place-items-center rounded-md text-muted hover:bg-hover hover:text-fg",
                      // Zoomed out, the hit area grows up and to both sides, off the screens under it.
                      "after:absolute after:-bottom-1 after:h-[max(100%,var(--hit-area))] after:w-[max(100%,var(--hit-area))]",
                      focusRing,
                    )}
                  >
                    <CloseIcon />
                  </button>
                </Tooltip>
              </section>
            );
          })}
          <svg
            aria-hidden="true"
            className="absolute overflow-visible"
            style={{ left: 0, top: 0, width: 1, height: 1 }}
          >
            <LineMarkers k={v.k} />
            <Lines items={links} tone="flow" />
            <Lines items={stateLinks} tone="state" />
          </svg>
          <LineLabels items={links} tone="flow" />
          <LineLabels items={stateLinks} tone="state" />

          {journey.nodes.map((node) => {
            const place = layout.nodes.find((each) => each.id === node.id);
            if (!place) return null;
            if (node.kind === "screen")
              return <Thumbnail key={node.id} screen={node} place={place} onOpen={setDetail} />;
            if (node.kind === "decision")
              return <DecisionNode key={node.id} label={node.label} place={place} />;
            return <StartNode key={node.id} label={node.label} place={place} />;
          })}

          {groups.map((group) => {
            const shown = Boolean(open[group.id]);
            return (
              <button
                key={group.id}
                type="button"
                aria-expanded={shown}
                aria-label={`${group.title}, ${statesLabel(group.states.length)}`}
                onClick={() => setOpen((all) => ({ ...all, [group.id]: !shown }))}
                className={cn(
                  // Zoomed out, the hit area grows down, off the screen above it.
                  "after:absolute after:top-0 after:left-1/2 after:h-[max(100%,var(--hit-area))] after:w-[max(100%,var(--hit-area))] after:-translate-x-1/2",
                  "absolute flex -translate-x-1/2 items-center gap-1 rounded-full border border-separator bg-panel pr-1.5 pl-2.5 text-xs whitespace-nowrap text-muted hover:bg-hover hover:text-fg aria-expanded:text-fg",
                  focusRing,
                )}
                style={{
                  left: group.place.chip.x,
                  top: group.place.chip.y,
                  height: CHIP.height,
                }}
              >
                {statesLabel(group.states.length)}
                {shown ? (
                  <ChevronDownIcon className="size-3.5 text-muted" />
                ) : (
                  <ChevronRightIcon className="size-3.5 text-muted" />
                )}
              </button>
            );
          })}

          {openGroups.flatMap((group) =>
            group.states.map((state) => {
              const place = group.place.states.find((each) => each.id === state.id);
              return place ? (
                <Thumbnail key={state.id} screen={state} place={place} onOpen={setDetail} />
              ) : null;
            }),
          )}
        </div>
      </div>

      <Minimap
        layout={layout}
        view={v}
        size={size}
        openGroups={openGroups.map((g) => g.id)}
        onCentre={centreOn}
      />

      <div data-map-overlay className="absolute right-3 bottom-3 z-10 flex items-center gap-2">
        <Toolbar
          aria-label="Zoom"
          className="rounded-md border border-popup-border bg-popup p-0.5 shadow-md"
        >
          <Tooltip content="Zoom out">
            <ToolbarButton aria-label="Zoom out" onClick={() => zoomCentre(1 / 1.2)}>
              <MinusIcon />
            </ToolbarButton>
          </Tooltip>
          <output
            aria-label="Zoom level"
            className="w-11 text-center text-xs text-muted tabular-nums"
          >
            {Math.round(v.k * 100)}%
          </output>
          <Tooltip content="Zoom in">
            <ToolbarButton aria-label="Zoom in" onClick={() => zoomCentre(1.2)}>
              <PlusIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
        <Toolbar
          aria-label="View"
          className="rounded-md border border-popup-border bg-popup p-0.5 shadow-md"
        >
          <Tooltip content="Fit the journey">
            <ToolbarButton aria-label="Fit the journey" onClick={refit}>
              <MaximizeIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </div>
      {actions}

      {detail !== null ? (
        <Detail
          id={detail}
          reviewOrder={reviewOrder}
          onOpen={setDetail}
          onClose={() => setDetail(null)}
        />
      ) : null}
    </div>
  );
}

// ---------- Minimap ----------

const MINI = { width: 176, height: 96, pad: 8 };

function Minimap({
  layout: { bounds, nodes, groups },
  view,
  size,
  openGroups,
  onCentre,
}: {
  layout: JourneyLayout;
  view: View;
  size: { width: number; height: number };
  openGroups: string[];
  onCentre: (x: number, y: number) => void;
}) {
  const s = Math.min(
    (MINI.width - MINI.pad * 2) / bounds.width,
    (MINI.height - MINI.pad * 2) / bounds.height,
  );
  const ox = (MINI.width - bounds.width * s) / 2 - bounds.x * s;
  const oy = (MINI.height - bounds.height * s) / 2 - bounds.y * s;
  const rect = (x: number, y: number, w: number, h: number, className: string, key: string) => (
    <rect
      key={key}
      x={ox + x * s}
      y={oy + y * s}
      width={w * s}
      height={h * s}
      rx={1}
      className={className}
    />
  );
  /** A screen's picture without its label, or the whole of a decision or a start. */
  const picture = (place: Rect & { id: string; image: number }, className: string) => {
    const height = place.image || place.height;
    return rect(place.x, place.y + place.height - height, place.width, height, className, place.id);
  };
  const toMap = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onCentre((event.clientX - box.left - ox) / s, (event.clientY - box.top - oy) / s);
  };
  const shownGroups = groups.filter((g) => openGroups.includes(g.id));
  return (
    <div
      data-map-overlay
      className="absolute bottom-3 left-3 z-10 rounded-lg border border-popup-border bg-popup shadow-md"
    >
      <svg
        role="img"
        aria-label="Minimap: click to move there"
        width={MINI.width}
        height={MINI.height}
        className="block cursor-pointer"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          toMap(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) toMap(event);
        }}
      >
        {shownGroups.map((g) =>
          rect(g.x, g.y, g.width, g.height, "fill-card stroke-separator", `group ${g.id}`),
        )}
        {nodes.map((node) =>
          picture(node, node.kind === "screen" ? "fill-muted/50" : "fill-muted/25"),
        )}
        {shownGroups.flatMap((g) => g.states.map((state) => picture(state, "fill-muted/35")))}
        {rect(
          -view.x / view.k,
          -view.y / view.k,
          size.width / view.k,
          size.height / view.k,
          "fill-fg/5 stroke-fg/40",
          "view",
        )}
      </svg>
    </div>
  );
}

// ---------- Detail ----------

// The review order as a tree: each step, with its states folded under it.
const treeOf = (reviewOrder: ReviewItem[]) =>
  reviewOrder.reduce<TreeNode[]>((nodes, item) => {
    const node = { value: item.screen.id, label: item.screen.title };
    const parent = nodes.at(-1);
    if (item.depth && parent) parent.children = [...(parent.children ?? []), node];
    else nodes.push(node);
    return nodes;
  }, []);

function Detail({
  id,
  reviewOrder,
  onOpen,
  onClose,
}: {
  id: string;
  reviewOrder: ReviewItem[];
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const index = reviewOrder.findIndex((item) => item.screen.id === id);
  const current = reviewOrder[index];
  const screenTree = treeOf(reviewOrder);
  const prev = reviewOrder[index - 1];
  const next = reviewOrder[index + 1];
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setRoom({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.focus(), []);
  if (!current) return null;
  const { size } = current.screen;
  const shown = size.width * Math.min(room.width / size.width, room.height / size.height, 0.75);

  return (
    // Open in place over the canvas, which goes inert meanwhile; it takes Escape and the arrows.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      open
      ref={dialog}
      aria-modal="true"
      aria-label={current.screen.title}
      tabIndex={-1}
      className="absolute inset-0 z-20 m-0 grid size-full max-h-none max-w-none grid-cols-[15rem_1fr_15rem] border-0 bg-panel/90 p-0 text-fg outline-none backdrop-blur-sm"
      onKeyDown={(event) => {
        // The tree uses the arrows itself: to move and to fold its groups.
        const inTree = (event.target as HTMLElement).closest("[role=tree]") !== null;
        if (event.key === "Escape") onClose();
        else if (inTree) return;
        else if (event.key === "ArrowLeft" && prev) onOpen(prev.screen.id);
        else if (event.key === "ArrowRight" && next) onOpen(next.screen.id);
        else return;
        event.preventDefault();
      }}
    >
      <div className="min-h-0 self-center overflow-auto py-6 pl-4">
        <Tree
          aria-label="Screens"
          items={screenTree}
          defaultExpanded={screenTree.flatMap((node) => (node.children ? [node.value] : []))}
          value={id}
          onValueChange={(value) => value && onOpen(value)}
          expandOnPress={false}
        />
      </div>
      <div className="grid min-h-0 grid-rows-[auto_1fr_auto] justify-items-center gap-4 py-6">
        <div className="grid justify-items-center gap-0.5 text-center">
          <h2 className="text-sm font-semibold">{current.screen.title}</h2>
          <p className="text-xs text-muted">{current.screen.caption}</p>
        </div>
        <div ref={box} className="grid min-h-0 w-full place-items-center">
          <div
            className="shadow-2xl ring-1 ring-popup-border"
            style={{ borderRadius: cornerOf(current.screen, shown) }}
          >
            <Shot screen={current.screen} width={shown} />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Button disabled={!prev} onClick={() => prev && onOpen(prev.screen.id)}>
            <ArrowLeftIcon />
            Prev
          </Button>
          <span className="text-xs text-muted tabular-nums">
            {index + 1} / {reviewOrder.length}
          </span>
          <Button disabled={!next} onClick={() => next && onOpen(next.screen.id)}>
            Next
            <ArrowRightIcon />
          </Button>
        </div>
      </div>
      <div className="justify-self-end p-3">
        <Tooltip content="Back to the canvas">
          <Button variant="ghost" icon aria-label="Close screen" onClick={onClose}>
            <CloseIcon />
          </Button>
        </Tooltip>
      </div>
    </dialog>
  );
}
