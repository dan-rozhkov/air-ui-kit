import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "./badge";
import { cn } from "./cn";

export type TaskStatus =
  | "starting"
  | "running"
  | "input"
  | "done"
  | "suspended"
  | "problem"
  | "archived";

const statusBadge: Record<TaskStatus, { label: string; tone: BadgeTone; busy?: boolean }> = {
  starting: { label: "Starting", tone: "info", busy: true },
  running: { label: "Running", tone: "info", busy: true },
  input: { label: "Input required", tone: "warning" },
  done: { label: "Done", tone: "success" },
  suspended: { label: "Suspended", tone: "neutral" },
  problem: { label: "Problem", tone: "error" },
  archived: { label: "Archived", tone: "neutral" },
};

export type Task = {
  value: string;
  title: string;
  status: TaskStatus;
  /** The agent's logo. */
  icon?: ReactNode;
  /** Muted second line: environment, branch, time. */
  meta?: ReactNode;
};

type TaskListProps = {
  "aria-label": string;
  tasks: Task[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A click or Enter on a row opens its task. The arrow keys only select. */
  onOpen?: (value: string) => void;
  className?: string;
};

// The task sidebar: two-line rows, the agent's logo, status on the right.
// Arrow keys move and select, typing jumps to a title.
export function TaskList({ tasks, onValueChange, onOpen, className, ...props }: TaskListProps) {
  return (
    <Listbox
      onValueChange={(value) => {
        if (value != null) onValueChange?.(String(value));
      }}
      className={cn("group/listbox grid gap-px outline-none", className)}
      {...props}
    >
      {tasks.map((task) => {
        const badge = statusBadge[task.status];
        return (
          <ListboxItem
            key={task.value}
            value={task.value}
            label={task.title}
            onClick={onOpen ? () => onOpen(task.value) : undefined}
            onKeyDown={
              onOpen
                ? (event) => {
                    if (event.key === "Enter") onOpen(task.value);
                  }
                : undefined
            }
            className={cn(
              "grid cursor-default grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 rounded-md px-2.5 py-2 outline-none select-none",
              "hover:bg-hover data-selected:bg-selection-inactive group-focus-within/listbox:data-selected:bg-selection",
              "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
              task.status === "archived" && "text-muted",
            )}
          >
            <span className="flex text-muted">{task.icon}</span>
            <span title={task.title} className="truncate text-sm">
              {task.title}
            </span>
            <Badge tone={badge.tone} busy={badge.busy} className="justify-self-end">
              {badge.label}
            </Badge>
            {task.meta ? (
              <span
                title={typeof task.meta === "string" ? task.meta : undefined}
                className="col-start-2 col-end-4 truncate text-xs text-muted"
              >
                {task.meta}
              </span>
            ) : null}
          </ListboxItem>
        );
      })}
    </Listbox>
  );
}
