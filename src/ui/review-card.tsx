import type { ReactNode } from "react";
import { cn } from "./cn";
import { DisplayText } from "./display-text";

type ReviewCardProps = {
  /** What the work belongs to: an icon and a task or project name. */
  source: { icon: ReactNode; label: ReactNode };
  /** What is asked of you, like "Deliverable review". Shown on the right of the top line. */
  kind?: ReactNode;
  /** An icon after the kind. */
  kindIcon?: ReactNode;
  title: string;
  description?: ReactNode;
  /** A look at the work: files, emails, a summary. */
  children?: ReactNode;
  /** The buttons at the bottom right: Request changes, Approve. */
  actions: ReactNode;
  className?: string;
};

/**
 * An ask for a human decision on finished work: where it comes from, what it is, a look
 * at it, and the buttons that answer. Same padding on every side; the top line sits on a
 * hairline. Stretched taller, the buttons stay at the bottom.
 */
export function ReviewCard({
  source,
  kind,
  kindIcon,
  title,
  description,
  children,
  actions,
  className,
}: ReviewCardProps) {
  return (
    <article
      aria-label={title}
      data-slot="review-card"
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-separator bg-card",
        className,
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-2 border-b border-separator px-pad text-sm">
        <span className="flex shrink-0 text-muted">{source.icon}</span>
        <span className="min-w-0 truncate">{source.label}</span>
        {kind ? (
          <span className="ml-auto flex shrink-0 items-center gap-2 text-muted">
            {kind}
            {kindIcon ? <span className="flex">{kindIcon}</span> : null}
          </span>
        ) : null}
      </header>
      <div className="flex flex-1 flex-col gap-pad p-pad-lg">
        <div className="grid gap-1.5">
          <h3 className="text-xl font-semibold text-balance">
            <DisplayText>{title}</DisplayText>
          </h3>
          {description ? <p className="text-sm text-muted text-pretty">{description}</p> : null}
        </div>
        {children}
        <footer className="mt-auto flex flex-wrap items-center justify-end gap-2 pt-1">
          {actions}
        </footer>
      </div>
    </article>
  );
}
