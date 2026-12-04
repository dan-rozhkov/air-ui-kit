import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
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
  /** Fade the last rows out, for a list that goes on below. */
  fade?: boolean;
  selected?: string;
  onSelect?: (id: string) => void;
  className?: string;
};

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
  fade,
  selected,
  onSelect,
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
  const stride = width ? Math.max(1, Math.ceil(88 / ((tick / span) * width))) : 1;
  const labels = ticks.filter(
    (t, i) =>
      i % stride === 0 &&
      (now === undefined || Math.abs(t - now) >= tick * 0.8 * stride) &&
      (to - t) / span > 0.05 &&
      (t - from) / span > 0.04,
  );
  const track = { "--gantt-list": `${listWidth}px` } as CSSProperties;

  return (
    <section
      aria-label={label}
      data-slot="gantt"
      style={track}
      className={cn(
        "grid grid-cols-[var(--gantt-list)_minmax(0,1fr)] grid-rows-[auto_1fr] text-sm",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="col-span-2 grid grid-cols-subgrid border-b border-separator text-muted"
      >
        <span className="flex h-row items-center gap-2 px-pad">
          <ListIcon />
          {heading}
        </span>
        <span ref={scale} className="relative h-row">
          {labels.map((t) => (
            <span
              key={t}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums"
              style={{ left: at(t) }}
            >
              {formatClock(t)}
            </span>
          ))}
          {now !== undefined ? (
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
              className="absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-accent"
              style={{ left: at(now) }}
            />
          ) : null}
        </div>
        <ol className="col-span-2 grid grid-cols-subgrid content-start">
          {steps.map((step) => {
            const quiet = step.status === "todo" || step.status === "queued";
            return (
              <li key={step.id} className="col-span-2 grid grid-cols-subgrid">
                <button
                  type="button"
                  aria-current={step.id === selected || undefined}
                  onClick={() => onSelect?.(step.id)}
                  className={cn(
                    "group/step col-span-2 grid h-11 grid-cols-subgrid text-left",
                    focusRing,
                    "focus-visible:-outline-offset-2",
                  )}
                >
                  <span className="sr-only">
                    {`${step.title}, ${statusLabels[step.status]}, ${formatClock(step.start)}${step.end ? ` to ${formatClock(step.end)}` : ""}`}
                  </span>
                  {/* A task row as on My Work: a rounded highlight inset from the column. */}
                  <span aria-hidden="true" className="flex min-w-0 items-center px-2">
                    <span
                      className={cn(
                        "flex h-[calc(var(--ui-control)+4px)] min-w-0 flex-1 items-center gap-3 rounded-md px-2",
                        "group-hover/step:bg-hover group-aria-current/step:bg-selection-inactive",
                      )}
                    >
                      <StatusIcon status={step.status} />
                      <span className={cn("truncate", quiet && "text-muted")}>{step.title}</span>
                    </span>
                  </span>
                  <span aria-hidden="true" className="relative min-w-0 overflow-hidden">
                    <span
                      className={cn(
                        "absolute top-1/2 z-20 inline-flex h-7 min-w-max -translate-y-1/2 items-center gap-2 rounded-md border border-popup-border bg-card pr-3 pl-2 whitespace-nowrap shadow-xs",
                        "transition-colors duration-100 group-hover/step:bg-hover motion-reduce:transition-none",
                        // The active bar takes the focus ring: 2px outline, 1px off the edge.
                        "group-aria-current/step:outline-solid group-aria-current/step:outline-2 group-aria-current/step:outline-offset-1 group-aria-current/step:outline-focus",
                        quiet && "text-muted",
                      )}
                      style={{
                        left: at(step.start),
                        width: step.end ? `${((step.end - step.start) / span) * 100}%` : undefined,
                      }}
                    >
                      <StatusIcon status={step.status} />
                      <span className="flex-1">{step.title}</span>
                      {step.owner ? <span className="-mr-1.5 flex">{step.owner}</span> : null}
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
