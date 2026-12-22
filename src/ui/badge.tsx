import type { ReactNode } from "react";
import { cn } from "./cn";

// Air badge: a solid fill with text of the same hue (deep fill and light text in dark).
const tones = {
  neutral: "bg-badge-neutral text-badge-neutral-fg",
  info: "bg-badge-info text-badge-info-fg",
  success: "bg-badge-success text-badge-success-fg",
  warning: "bg-badge-warning text-badge-warning-fg",
  error: "bg-badge-error text-badge-error-fg",
};

export type BadgeTone = keyof typeof tones;

type BadgeProps = {
  tone?: BadgeTone;
  /** Spins a small ring before the text, for work in progress. */
  busy?: boolean;
  children: ReactNode;
  className?: string;
};

/** A status or role label: Running, Failed, Admin. */
export function Badge({ tone = "neutral", busy, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-4.5 shrink-0 items-center gap-1 rounded-sm px-1.5 text-xs leading-none font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {busy ? (
        <span
          aria-hidden="true"
          className="size-2.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent motion-reduce:animate-none"
        />
      ) : null}
      {children}
    </span>
  );
}
