import type { ReactNode } from "react";
import { cn } from "./cn";

// Int UI Badge, secondary style: a tinted fill with a stronger text of the same hue.
const tones = {
  neutral: "bg-hover text-muted",
  info: "bg-accent/20 text-link",
  success: "bg-success/20 text-success",
  warning: "bg-warning/20 text-warning",
  error: "bg-error/20 text-error",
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
