import type { ComponentProps, ReactNode } from "react";
import { cn, focusRing } from "./cn";
import { ChevronDownIcon, CloseIcon } from "./icons";

// A neutral reference to a thing: the agent a step runs as, the document it reads, the
// person it notifies. Quieter than a Badge, which names a state. The height follows the
// density, 6px under a control, so a chip sits inside a step row with room around it.
export const chipClass = cn(
  "inline-flex h-[calc(var(--spacing-control)-6px)] max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-md bg-hover px-1.5 text-xs whitespace-nowrap text-fg",
  "[&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted",
);

/** The press states for a chip that opens a picker. */
export const chipButtonClass = cn(
  chipClass,
  "cursor-default transition-colors duration-100 select-none hover:bg-pressed data-open:bg-pressed motion-reduce:transition-none",
  focusRing,
);

type ChipProps = {
  /** A 16px icon, an AgentMark or a small Avatar before the text. */
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * A thing a step or a run refers to: Claude, Triage runbook, #shop-api. With
 * `onRemove` it ends in a small close button, for a skill or a document you can take off.
 */
export function Chip({
  icon,
  children,
  className,
  onRemove,
  removeLabel,
}: ChipProps & { onRemove?: () => void; removeLabel?: string }) {
  return (
    <span data-slot="chip" className={cn(chipClass, onRemove && "pr-0.5", className)}>
      {icon}
      <span className="truncate">{children}</span>
      {onRemove ? (
        <button
          type="button"
          aria-label={removeLabel ?? `Remove ${typeof children === "string" ? children : ""}`}
          onClick={onRemove}
          className={cn(
            "-ml-0.5 grid size-[calc(var(--spacing-control)-12px)] place-items-center rounded-sm text-muted hover:bg-pressed hover:text-fg [&_svg]:size-3",
            focusRing,
          )}
        >
          <CloseIcon />
        </button>
      ) : null}
    </span>
  );
}

/** A chip that opens a menu or a picker: a chevron after the text. */
export function ChipButton({
  icon,
  children,
  className,
  ...props
}: Omit<ComponentProps<"button">, "className" | "children"> & ChipProps) {
  return (
    <button
      type="button"
      data-slot="chip"
      className={cn(chipButtonClass, "pr-1", className)}
      {...props}
    >
      {icon}
      <span className="truncate">{children}</span>
      <ChevronDownIcon className="size-3 text-muted" />
    </button>
  );
}
