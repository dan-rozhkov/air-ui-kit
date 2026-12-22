import type { ReactNode } from "react";
import { cn, focusRing } from "./cn";
import { ArrowRightIcon, PlusIcon } from "./icons";

// A routine's steps from top to bottom: the trigger, then each action, joined by a line
// that runs through the step icons. A step that picks an outcome lists its branches
// under it. Click a step's title to select it; chips inside stay their own controls.

// The connector runs at x 20-21: through the 20px step icons (1px border + 10px padding)
// and through the elbows of the outcomes under them.

/** The 20px tile with the step kind's icon. */
function StepIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="inline-grid size-5 shrink-0 place-items-center rounded-md bg-hover text-fg [&_svg]:size-3.5"
    >
      {children}
    </span>
  );
}

/** The steps, in order. */
export function StepFlow({
  "aria-label": label,
  children,
  className,
}: {
  "aria-label": string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <ol aria-label={label} data-slot="step-flow" className={cn("grid", className)}>
      {children}
    </ol>
  );
}

type StepProps = {
  /** The step kind's icon: a bolt for the trigger, a document, a split, a bell. */
  icon: ReactNode;
  /** What the step does. Put StepTokens in it for the parts you can change. */
  title: ReactNode;
  /** Names the step for assistive tech when the title holds tokens. */
  label?: string;
  /** Who or what the step uses, on the right: a Chip, a ChipButton or a ChipPicker. */
  end?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
  /** Branches of a step that picks an outcome: StepOutcome items. */
  children?: ReactNode;
};

/** One step: a card with its icon, title and what it uses. */
export function Step({ icon, title, label, end, selected, onSelect, children }: StepProps) {
  return (
    <li
      data-slot="step"
      className={cn(
        "relative not-first:pt-3",
        // The line from the step above to this one's icon.
        "not-first:before:absolute not-first:before:top-0 not-first:before:h-3 not-first:before:w-px not-first:before:bg-border",
        "not-first:before:left-5",
      )}
    >
      <div
        data-selected={selected ? "" : undefined}
        className="relative rounded-lg border border-border data-selected:border-focus data-selected:shadow-[0_0_0_1px_var(--color-focus)]"
      >
        <div className="flex h-[calc(var(--spacing-control)+10px)] items-center gap-2.5 px-2.5">
          <StepIcon>{icon}</StepIcon>
          <button
            type="button"
            aria-pressed={selected}
            aria-label={label}
            onClick={onSelect}
            className={cn(
              "min-w-0 flex-1 truncate text-left text-sm",
              // The whole card answers the click; chips sit above this layer.
              "after:absolute after:inset-0 after:rounded-lg",
              "outline-none focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-1 focus-visible:after:outline-focus",
            )}
          >
            {title}
          </button>
          {end ? (
            <span className="relative z-10 flex shrink-0 items-center gap-1">{end}</span>
          ) : null}
        </div>
        {children ? (
          <ul aria-label="Outcomes" className="relative z-10 grid pr-1 pb-1.5 pl-[19px]">
            {children}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

/** A value in a step's title you can change: the app, the event, the channel. */
export function StepToken({ children }: { children: ReactNode }) {
  return (
    <>
      {/* A real space, so the title reads "GitHub is opened" to assistive tech. */}{" "}
      <span className="rounded-sm bg-badge-info px-1 py-px text-badge-info-fg">{children}</span>
    </>
  );
}

/** A branch of an outcome step: the outcome, an arrow, what happens then, who does it. */
export function StepOutcome({
  outcome,
  action,
  end,
}: {
  outcome: string;
  action: string;
  end?: ReactNode;
}) {
  return (
    <li
      data-slot="step-outcome"
      className={cn(
        // 19 + 15 + the row's 6px: the outcome starts where the step's title does.
        "relative pl-[15px]",
        // An elbow from the line into the row, and the line on to the next branch.
        "before:absolute before:top-0 before:left-0 before:h-1/2 before:w-2.5 before:rounded-bl-md before:border-b before:border-l before:border-border",
        "not-last:after:absolute not-last:after:top-0 not-last:after:left-0 not-last:after:h-full not-last:after:w-px not-last:after:bg-border",
      )}
    >
      <div className="flex h-control items-center gap-2 rounded-md px-1.5 text-sm hover:bg-hover">
        <span className="font-medium">{outcome}</span>
        <ArrowRightIcon aria-label="then" className="size-3.5 shrink-0 text-muted" />
        <span title={action} className="min-w-0 flex-1 truncate">
          {action}
        </span>
        {end}
      </div>
    </li>
  );
}

/** The last item: a dashed card that adds a step. */
export function AddStep({
  onClick,
  children = "Add step",
}: {
  onClick?: () => void;
  children?: ReactNode;
}) {
  return (
    <li
      className={cn(
        "relative pt-3 before:absolute before:top-0 before:h-3 before:w-px before:bg-border",
        "before:left-5",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex h-control w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border text-sm text-muted hover:bg-hover hover:text-fg",
          focusRing,
        )}
      >
        <PlusIcon className="size-3.5" />
        {children}
      </button>
    </li>
  );
}

/** Steps as a short list without cards, for a routine summed up in a message. */
export function StepList({
  "aria-label": label,
  steps,
  className,
}: {
  "aria-label": string;
  steps: { icon: ReactNode; title: ReactNode; end?: ReactNode }[];
  className?: string;
}) {
  return (
    <ul aria-label={label} data-slot="step-list" className={cn("grid", className)}>
      {steps.map((step, i) => (
        <li key={i} className="flex h-row items-center gap-2.5 text-sm">
          <StepIcon>{step.icon}</StepIcon>
          <span className="min-w-0 flex-1 truncate">{step.title}</span>
          {step.end ? <span className="shrink-0 text-xs text-muted">{step.end}</span> : null}
        </li>
      ))}
    </ul>
  );
}
