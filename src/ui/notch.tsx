import { type ReactNode, useId } from "react";
import { cn, focusRing } from "./cn";
import { StatusIcon, type WorkStatus } from "./status-icon";

export type NotchItem = {
  id: string;
  title: string;
  /** Who it waits on or what kind of ask: "Your input", "Your review". */
  detail: string;
  status: WorkStatus;
};

type NotchPanelProps = {
  /** The section name, like "Needs action". The count follows it. */
  title: string;
  items: NotchItem[];
  /** Left of the top line: the app mark. */
  start?: ReactNode;
  /** Right of the top line: icon buttons. */
  end?: ReactNode;
  onSelect?: (id: string) => void;
  className?: string;
};

/**
 * The menu bar companion: a black panel that drops from the MacBook notch and lists
 * what waits on you. It is dark in both themes, since it grows out of the hardware.
 */
export function NotchPanel({ title, items, start, end, onSelect, className }: NotchPanelProps) {
  const headingId = useId();
  return (
    <section
      data-theme="dark"
      data-slot="notch-panel"
      aria-labelledby={headingId}
      className={cn(
        "w-[440px] rounded-b-[26px] border-x border-b border-white/10 bg-black px-3 pt-2 pb-3 text-fg shadow-[0_12px_32px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      <div className="flex h-9 items-center gap-2 px-1.5">
        {start}
        <span className="ml-auto flex items-center gap-1">{end}</span>
      </div>
      <h2 id={headingId} className="flex h-8 items-center gap-2 px-2 text-sm text-muted">
        {title}
        <span className="tabular-nums">{items.length}</span>
      </h2>
      <ul className="grid gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect?.(item.id)}
              className={cn(
                "grid w-full grid-cols-[16px_minmax(0,1fr)] items-center gap-x-3 rounded-[14px] bg-panel px-3.5 py-2.5 text-left",
                "transition-colors duration-100 hover:bg-hover motion-reduce:transition-none",
                focusRing,
              )}
            >
              <StatusIcon status={item.status} className="row-span-2" />
              <span className="truncate text-sm">{item.title}</span>
              <span className="truncate text-xs text-muted">{item.detail}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
