import { cn } from "./cn";
import { EyeIcon, SnoozeIcon } from "./icons";

/**
 * Where a task or step stands. needs: waits for you; review: done, waits for a check;
 * progress: an agent or person works on it; queued: starts later on its own;
 * todo: not planned yet; snoozed: hidden for now; stopped: ended before it finished;
 * done: finished.
 */
export type WorkStatus =
  | "needs"
  | "review"
  | "progress"
  | "queued"
  | "todo"
  | "snoozed"
  | "stopped"
  | "done";

export const statusLabels: Record<WorkStatus, string> = {
  needs: "Needs you",
  review: "For review",
  progress: "In progress",
  queued: "Queued",
  todo: "To do",
  snoozed: "Snoozed",
  stopped: "Stopped",
  done: "Done",
};

/** The colour each status draws in, for a legend swatch or a count bar. */
export const statusColors: Record<WorkStatus, string> = {
  needs: "var(--color-status-needs)",
  review: "var(--color-status-review)",
  progress: "var(--color-status-progress)",
  queued: "var(--color-muted)",
  todo: "var(--color-muted)",
  snoozed: "var(--color-muted)",
  stopped: "var(--color-muted)",
  done: "var(--color-success)",
};

type StatusIconProps = {
  status: WorkStatus;
  /** Read out in place of the status name. Without it and `label`, the icon is decorative. */
  label?: string;
  className?: string;
};

/**
 * A status mark: a 16px drawing in the status colour. Decorative unless given a label,
 * since the text beside it usually says the same.
 */
export function StatusIcon({ status, label, className }: StatusIconProps) {
  const a11y = label
    ? ({ role: "img", "aria-label": label } as const)
    : ({ "aria-hidden": true } as const);
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 16 16",
    "data-slot": "status-icon",
    "data-status": status,
    ...a11y,
  } as const;
  const base = cn("shrink-0", className);
  switch (status) {
    case "needs":
      return (
        <svg {...common} className={cn("text-status-needs", base)}>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="3" fill="currentColor" />
        </svg>
      );
    case "review":
      return (
        <EyeIcon
          {...a11y}
          data-slot="status-icon"
          data-status={status}
          strokeWidth="1.5"
          className={cn("text-status-review", base)}
        />
      );
    case "progress":
      return (
        <svg {...common} className={cn("text-status-progress", base)}>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2a6 6 0 0 0 0 12z" fill="currentColor" />
        </svg>
      );
    case "queued":
      return (
        <svg {...common} className={cn("text-muted", base)}>
          <circle
            cx="8"
            cy="8"
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="1.6 2.1"
          />
        </svg>
      );
    case "todo":
      return (
        <svg {...common} className={cn("text-muted", base)}>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "snoozed":
      return (
        <SnoozeIcon
          {...a11y}
          data-slot="status-icon"
          data-status={status}
          className={cn("text-muted", base)}
        />
      );
    case "stopped":
      return (
        <svg {...common} className={cn("text-muted", base)}>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="5.5" y="5.5" width="5" height="5" rx="0.75" fill="currentColor" />
        </svg>
      );
    case "done":
      return (
        <svg {...common} className={cn("text-success", base)}>
          <circle cx="8" cy="8" r="6.5" fill="currentColor" />
          <path
            d="m5.25 8.25 1.9 1.9 3.6-3.9"
            fill="none"
            stroke="var(--panel)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
