import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { cn, focusRing } from "./cn";
import { ListIcon } from "./icons";
import { StatusIcon, statusLabels, type WorkStatus } from "./status-icon";

export type GanttStep = {
  id: string;
  title: string;
  status: WorkStatus;
  /** When the step starts, in minutes from midnight: 13 * 60 + 30 is 1:30 PM. */
  start: number;
  /** When it ends or is planned to. The bar spans start to end; without it, it fits its text. */
  end?: number;
  /** Shown at the end of the bar, like an agent mark or an avatar. */
  owner?: ReactNode;
  /** Ids of the steps this one waits for. With `dependencies`, an arrow runs from each to it. */
  after?: string[];
};

type GanttProps = {
  "aria-label": string;
  steps: GanttStep[];
  /** The visible window, in minutes from midnight. */
  from: number;
  to: number;
  /** Minutes between time labels. 30 by default. */
  tick?: number;
  /** The current time. Draws the accent line and its label. */
  now?: number;
  /** The list column's heading. */
  heading?: string;
  /** The list column's width in px. 280 by default. */
  listWidth?: number;
  /**
   * The narrowest an hour of the scale may get, in px. Set it and a scale that does not
   * fit scrolls sideways in the parent while the list column stays put; the parent
   * needs \`overflow-x-auto\` and the panel's background behind the gantt. Without it the
   * scale squeezes into whatever width there is.
   */
  hourWidth?: number;
  /** Fade the last rows out, for a list that goes on below. */
  fade?: boolean;
  selected?: string;
  onSelect?: (id: string) => void;
  /** Draw an arrow from the end of each step to the start of every step that waits for it. */
  dependencies?: boolean;
  /**
   * Makes the bars movable along the time scale: drag a bar, or focus its row and press
   * the left or right arrow. Called once, on release, with the new start and end.
   */
  onMove?: (id: string, start: number, end: number | undefined) => void;
  /** Minutes a moved bar snaps to. 10 by default. */
  snap?: number;
  className?: string;
};

/** Row height in px: the rows are h-11. */
const ROW = 44;
/** How far an arrow runs out of a bar before it turns, in px. */
const STUB = 10;
/** Arrowhead length, in px. */
const TIP = 5;

/** An orthogonal polyline with its corners rounded. */
function elbow(points: [number, number][], radius = 4) {
  let d = `M${points[0]![0]},${points[0]![1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1]!;
    const [x, y] = points[i]!;
    const [nx, ny] = points[i + 1]!;
    const r = Math.min(radius, Math.abs(x - px + y - py) / 2, Math.abs(nx - x + ny - y) / 2);
    const inX = Math.sign(x - px);
    const inY = Math.sign(y - py);
    const outX = Math.sign(nx - x);
    const outY = Math.sign(ny - y);
    d += ` L${x - inX * r},${y - inY * r} Q${x},${y} ${x + outX * r},${y + outY * r}`;
  }
  const [lx, ly] = points[points.length - 1]!;
  return `${d} L${lx},${ly}`;
}

/** "1:30 PM", or "1:30" without the period. */
export function formatClock(minutes: number, period = true) {
  const h = Math.floor(minutes / 60) % 24;
  const m = String(minutes % 60).padStart(2, "0");
  const h12 = h % 12 || 12;
  return period ? `${h12}:${m} ${h < 12 ? "AM" : "PM"}` : `${h12}:${m}`;
}

/**
 * Steps on a time axis: the step list on the left, and on the right each step as a
 * bar that starts at its time. Grid lines mark the labels, an accent line marks now.
 * Each row is one button, read out as the step, its status and its start.
 */
export function Gantt({
  "aria-label": label,
  steps,
  from,
  to,
  tick = 30,
  now,
  heading = "Step",
  listWidth = 280,
  hourWidth,
  fade,
  selected,
  onSelect,
  dependencies,
  onMove,
  snap = 10,
  className,
}: GanttProps) {
  const span = to - from;
  const at = (minutes: number) => `${((minutes - from) / span) * 100}%`;
  const ticks: number[] = [];
  for (let t = Math.ceil(from / tick) * tick; t < to; t += tick) if (t > from) ticks.push(t);
  // On a narrow scale every second or third label goes, so they never touch. The now
  // label takes the place of those it would overlap, and one at either edge would be cut.
  const scale = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = scale.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // A drag moves one bar by whole snaps; the parent hears of it once, on release.
  const [drag, setDrag] = useState<{ id: string; x: number; delta: number } | null>(null);
  const dragged = useRef(false);
  const shift = (step: GanttStep, delta: number) => {
    const length = (step.end ?? step.start) - step.start;
    const start = Math.min(Math.max(step.start + delta, from), to - length);
    return { start, end: step.end === undefined ? undefined : start + length };
  };
  const placed = steps.map((step) =>
    drag?.id === step.id ? { ...step, ...shift(step, drag.delta) } : step,
  );
  const moving = drag && drag.delta !== 0 ? placed.find((step) => step.id === drag.id) : undefined;

  const grab = (step: GanttStep) => (event: PointerEvent<HTMLElement>) => {
    if (!onMove || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragged.current = false;
    setDrag({ id: step.id, x: event.clientX, delta: 0 });
  };
  const pull = (event: PointerEvent<HTMLElement>) => {
    if (!drag || !width) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 3) dragged.current = true;
    const delta = Math.round(((dx / width) * span) / snap) * snap;
    if (delta !== drag.delta) setDrag({ ...drag, delta });
  };
  const drop = (step: GanttStep) => () => {
    if (!drag) return;
    const next = shift(step, drag.delta);
    setDrag(null);
    if (!dragged.current) return;
    onSelect?.(step.id);
    if (next.start !== step.start) onMove?.(step.id, next.start, next.end);
  };
  const nudge = (step: GanttStep) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!onMove || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    const next = shift(step, event.key === "ArrowLeft" ? -snap : snap);
    if (next.start !== step.start) onMove(step.id, next.start, next.end);
  };

  // Arrows leave a bar where it ends on screen, and a bar is never narrower than its text,
  // so the bar widths are watched.
  const bars = useRef(new Map<string, HTMLElement>());
  const [barWidths, setBarWidths] = useState<Record<string, number>>({});
  const ids = steps.map((step) => step.id).join(" ");
  useLayoutEffect(() => {
    if (!dependencies) return;
    // The observer reports after layout and before paint; flushSync draws the arrows in
    // that same frame, so they never show for a frame from the bar's start.
    const observer = new ResizeObserver((entries) =>
      flushSync(() =>
        setBarWidths((widths) => {
          let next = widths;
          for (const { target } of entries) {
            const node = target as HTMLElement;
            const id = node.dataset.step ?? "";
            if (widths[id] === node.offsetWidth) continue;
            if (next === widths) next = { ...widths };
            next[id] = node.offsetWidth;
          }
          return next;
        }),
      ),
    );
    for (const node of bars.current.values()) observer.observe(node);
    return () => observer.disconnect();
  }, [dependencies, ids]);
  const px = (minutes: number) => ((minutes - from) / span) * width;
  const rowOf = new Map(placed.map((step, i) => [step.id, i]));
  const links =
    dependencies && width
      ? placed.flatMap((target, i) =>
          (target.after ?? []).flatMap((id) => {
            const j = rowOf.get(id);
            const source = j === undefined ? undefined : placed[j];
            const measured = source && barWidths[source.id];
            if (!source || j === undefined || !measured) return [];
            const x1 = px(source.start) + measured;
            const y1 = j * ROW + ROW / 2;
            const x2 = px(target.start);
            const y2 = i * ROW + ROW / 2;
            const points: [number, number][] =
              x2 - STUB >= x1 + STUB
                ? [
                    [x1, y1],
                    [x1 + STUB, y1],
                    [x1 + STUB, y2],
                    [x2, y2],
                  ]
                : // The target starts left of the source's end: turn back between the rows.
                  [
                    [x1, y1],
                    [x1 + STUB, y1],
                    [x1 + STUB, y2 + (y2 > y1 ? -ROW / 2 : ROW / 2)],
                    [x2 - STUB, y2 + (y2 > y1 ? -ROW / 2 : ROW / 2)],
                    [x2 - STUB, y2],
                    [x2, y2],
                  ];
            return [
              {
                key: `${source.id}-${target.id}`,
                // The line stops where the arrowhead starts.
                d: elbow([...points.slice(0, -1), [x2 - TIP, y2]]),
                tip: { x: x2, y: y2 },
                late: target.start < (source.end ?? source.start),
                active: selected === source.id || selected === target.id,
              },
            ];
          }),
        )
      : [];
  const titles = new Map(steps.map((step) => [step.id, step.title]));

  const stride = width ? Math.max(1, Math.ceil(88 / ((tick / span) * width))) : 1;
  const labels = ticks.filter(
    (t, i) =>
      i % stride === 0 &&
      (now === undefined || Math.abs(t - now) >= tick * 0.8 * stride) &&
      (to - t) / span > 0.05 &&
      (t - from) / span > 0.04,
  );
  const track = {
    "--gantt-list": `${listWidth}px`,
    "--gantt-scale": hourWidth ? `${Math.round((span / 60) * hourWidth)}px` : "0px",
  } as CSSProperties;
  // With a fixed hour the list column sticks to the left edge. A backing as tall as the
  // body covers the bars and grid lines that scroll under it, and its right border stands
  // in for the grid's own, which scrolls away.
  const pinned = hourWidth ? "sticky left-0 z-30" : undefined;

  return (
    <section
      aria-label={label}
      data-slot="gantt"
      style={track}
      className={cn(
        "grid grid-cols-[var(--gantt-list)_minmax(var(--gantt-scale),1fr)] grid-rows-[auto_1fr] text-sm",
        hourWidth ? "w-max min-w-full" : undefined,
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="col-span-2 grid grid-cols-subgrid border-b border-separator text-muted"
      >
        <span
          className={cn("flex h-row items-center gap-2 px-pad", pinned && `${pinned} bg-panel`)}
        >
          <ListIcon />
          {heading}
        </span>
        <span ref={scale} className="relative h-row">
          {/* While a bar moves, the scale reads its new start and end instead. */}
          {(moving
            ? [moving.start, ...(moving.end === undefined ? [] : [moving.end])]
            : labels
          ).map((t) => (
            <span
              key={t}
              className={cn(
                "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums",
                moving && "font-medium text-fg",
              )}
              style={{ left: at(t) }}
            >
              {formatClock(t)}
            </span>
          ))}
          {now !== undefined && !moving ? (
            <span
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 font-medium text-accent tabular-nums"
              style={{ left: at(now) }}
            >
              {formatClock(now, false)}
            </span>
          ) : null}
        </span>
      </div>
      <div
        className={cn(
          "relative col-span-2 grid grid-cols-subgrid",
          fade && "mask-[linear-gradient(to_bottom,black_55%,transparent)]",
        )}
      >
        {/* Grid lines and the now line, behind the bars. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 left-(--gantt-list) -ml-px border-l border-separator"
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute inset-y-0 w-px bg-separator/60"
              style={{ left: at(t) }}
            />
          ))}
          {now !== undefined ? (
            <span
              data-slot="gantt-now"
              className="absolute inset-y-0 z-10 w-px bg-accent/40"
              style={{ left: at(now) }}
            />
          ) : null}
          {links.length ? (
            <svg
              data-slot="gantt-links"
              className="absolute inset-0 size-full overflow-visible text-muted"
              fill="none"
            >
              {/* The selected step's arrows go last, so they cross over the others. */}
              {links
                .toSorted((a, b) => Number(a.active) - Number(b.active))
                .map((link) => (
                  <g
                    key={link.key}
                    data-slot="gantt-link"
                    className={cn(link.active && "text-accent", link.late && "text-error")}
                  >
                    <path
                      d={link.d}
                      stroke="currentColor"
                      strokeWidth={link.active ? 1.5 : 1}
                      strokeDasharray={link.late ? "3 3" : undefined}
                    />
                    <path
                      d={`M${link.tip.x},${link.tip.y} l${-TIP},-3.5 v7 z`}
                      fill="currentColor"
                    />
                  </g>
                ))}
            </svg>
          ) : null}
        </div>
        {hourWidth ? (
          <div
            aria-hidden="true"
            className="sticky left-0 z-25 col-start-1 row-start-1 border-r border-separator bg-panel"
          />
        ) : null}
        <ol className="col-span-2 col-start-1 row-start-1 grid grid-cols-subgrid content-start">
          {placed.map((step) => {
            const original = steps.find((s) => s.id === step.id) ?? step;
            const waits = dependencies
              ? (step.after ?? []).flatMap((id) => titles.get(id) ?? [])
              : [];
            const quiet = step.status === "todo" || step.status === "queued";
            return (
              <li key={step.id} className="col-span-2 grid grid-cols-subgrid">
                <button
                  type="button"
                  aria-current={step.id === selected || undefined}
                  aria-keyshortcuts={onMove ? "ArrowLeft ArrowRight" : undefined}
                  onClick={() => {
                    // A drag ends in a click; the drag has handled it.
                    if (dragged.current) dragged.current = false;
                    else onSelect?.(step.id);
                  }}
                  onKeyDown={nudge(original)}
                  className={cn(
                    "group/step col-span-2 grid h-11 grid-cols-subgrid text-left",
                    focusRing,
                    "focus-visible:-outline-offset-2",
                  )}
                >
                  <span className="sr-only">
                    {`${step.title}, ${statusLabels[step.status]}, ${formatClock(step.start)}${step.end ? ` to ${formatClock(step.end)}` : ""}${waits.length ? `, after ${waits.join(", ")}` : ""}`}
                  </span>
                  {/* A task row as on My Work: a rounded highlight inset from the column. */}
                  <span
                    aria-hidden="true"
                    className={cn("flex min-w-0 items-center px-inset", pinned)}
                  >
                    <span
                      className={cn(
                        "flex h-[calc(var(--ui-control)+4px)] min-w-0 flex-1 items-center gap-3 rounded-md px-2.5",
                        "group-hover/step:bg-hover group-aria-current/step:bg-selection-inactive",
                      )}
                    >
                      <StatusIcon status={step.status} />
                      <span className={cn("truncate", quiet && "text-muted")}>{step.title}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="relative min-w-0 overflow-hidden">
                    <span
                      ref={(node) => {
                        if (node) bars.current.set(step.id, node);
                        else bars.current.delete(step.id);
                      }}
                      data-slot="gantt-bar"
                      data-step={step.id}
                      data-dragging={drag?.id === step.id || undefined}
                      onPointerDown={grab(original)}
                      onPointerMove={pull}
                      onPointerUp={drop(original)}
                      onPointerCancel={() => setDrag(null)}
                      className={cn(
                        "absolute top-1/2 z-20 inline-flex h-7 min-w-max -translate-y-1/2 items-center gap-2 rounded-md border border-popup-border bg-card pr-3 pl-2 whitespace-nowrap shadow-xs",
                        // Hover lays the overlay grey over the card, so arrows never show through.
                        // No colour transition: it would fade the selection outline in from the text colour.
                        "group-hover/step:bg-[linear-gradient(var(--color-hover),var(--color-hover))]",
                        onMove &&
                          "cursor-grab touch-pan-y select-none data-dragging:cursor-grabbing data-dragging:shadow-md",
                        // The active bar takes the focus ring: 2px outline, 1px off the edge.
                        "group-aria-current/step:outline-solid group-aria-current/step:outline-2 group-aria-current/step:outline-offset-1 group-aria-current/step:outline-focus",
                        quiet && "text-muted",
                        // With arrows the bar keeps to its time exactly and clips its title.
                        dependencies && step.end !== undefined && "min-w-14",
                      )}
                      style={{
                        left: at(step.start),
                        width: step.end ? `${((step.end - step.start) / span) * 100}%` : undefined,
                      }}
                    >
                      <StatusIcon status={step.status} />
                      <span className={cn("flex-1", dependencies && "min-w-0 truncate")}>
                        {step.title}
                      </span>
                      {step.owner ? (
                        <span className="-mr-1.5 flex shrink-0">{step.owner}</span>
                      ) : null}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
