import { type ReactNode, useState } from "react";
import { type AgentName, AgentMark } from "@/catalog/agents";
import { ScreenLink, type ScreenPath } from "@/catalog/screen";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  FolderIcon,
  MaximizeIcon,
  MinimizeIcon,
  PencilIcon,
  ReturnIcon,
  UserPlusIcon,
} from "@/ui/icons";
import { Input } from "@/ui/input";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

// Parts the work screens share, so a task, an ask and a review look the same on the
// Inbox (My Work), Task timeline, Review and Project overview screens.

/** A task property. Every value starts with a 20px icon box, so the text lines up. */
export function Property({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="contents">
      <dt className="flex h-8 items-center text-muted">{label}</dt>
      <dd className="flex h-8 min-w-0 items-center gap-2">
        <span className="inline-grid size-5 shrink-0 place-items-center text-muted">{icon}</span>
        {children}
      </dd>
    </div>
  );
}

/** Keycap for an answer's shortcut, or an icon in its place. */
export function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid size-6 shrink-0 place-items-center rounded-md border border-border font-sans text-xs text-muted [&_svg]:size-3.5">
      {children}
    </kbd>
  );
}

/**
 * The answers to an ask: one row per answer with its number key, the picked one
 * pressed. With `other`, a last row takes a typed answer.
 */
export function AnswerList({
  answers,
  value,
  onValueChange,
  other,
}: {
  answers: string[];
  value: number | null;
  onValueChange: (index: number) => void;
  /** The placeholder of the typed answer. Without it there is no Other row. */
  other?: string;
}) {
  return (
    <ul aria-label="Answers" className="grid gap-0.5">
      {answers.map((text, i) => (
        <li key={text}>
          <button
            type="button"
            aria-pressed={value === i}
            onClick={() => onValueChange(i)}
            className={cn(
              "flex h-control w-full items-center gap-3 rounded-md px-1 text-left text-sm hover:bg-hover aria-pressed:bg-selection",
              focusRing,
            )}
          >
            <Keycap>{i + 1}</Keycap>
            {text}
          </button>
        </li>
      ))}
      {other ? (
        <li className="flex items-center gap-3 px-1 pt-1 text-sm">
          <Keycap>
            <PencilIcon />
          </Keycap>
          <span>Other</span>
          <Input aria-label="Other answer" placeholder={other} className="flex-1" />
        </li>
      ) : null}
    </ul>
  );
}

/** Skip on the left, Reassign and Submit on the right. Submit waits for an answer. */
export function AskActions({ ready, onSubmit }: { ready: boolean; onSubmit?: () => void }) {
  return (
    <>
      <Button variant="ghost" className="mr-auto -ml-2.5 min-w-0 px-2.5">
        Skip
      </Button>
      <Button variant="ghost" className="min-w-0 px-2.5">
        Reassign
      </Button>
      <Button variant="primary" disabled={!ready} onClick={onSubmit}>
        Submit
        <ReturnIcon className="size-3.5 opacity-70" />
      </Button>
    </>
  );
}

/** An agent's question with its answers, on the page background. */
export function AskCard({
  agent,
  question,
  answers,
  count,
  other = "Type your answer",
  onSubmit,
}: {
  agent: AgentName;
  question: string;
  answers: string[];
  /** Where this ask is among the open ones, like "1 of 2". */
  count?: string;
  other?: string;
  /** Called with the chosen answer. The card then keeps it as the record. */
  onSubmit?: (answer: string) => void;
}) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  return (
    <article
      aria-label={`${agent} asked you`}
      className="grid gap-3 rounded-lg border border-separator bg-card p-3"
    >
      <header className="-my-1 flex items-center gap-2 text-sm">
        <AgentMark name={agent} />
        <span>{agent} asked you</span>
        {count ? <span className="ml-auto text-xs text-muted">{count}</span> : null}
        <Button
          variant="ghost"
          icon
          aria-label="Collapse question"
          className={cn("-mr-1.5 text-muted", !count && "ml-auto")}
        >
          <ChevronDownIcon />
        </Button>
      </header>
      <h3 className="text-base font-medium text-pretty">{question}</h3>
      <AnswerList
        answers={answers}
        value={answer}
        onValueChange={(i) => !sent && setAnswer(i)}
        other={other}
      />
      <footer className="flex items-center gap-2 pt-1">
        {sent ? (
          <span className="flex h-control items-center gap-1.5 text-sm text-muted">
            <CheckIcon className="text-success" />
            You answered. {agent} continues.
          </span>
        ) : (
          <AskActions
            ready={answer !== null}
            onSubmit={() => {
              const chosen = answer === null ? undefined : answers[answer];
              if (chosen === undefined) return;
              setSent(true);
              onSubmit?.(chosen);
            }}
          />
        )}
      </footer>
    </article>
  );
}

/** Whether a side panel fills the window, and how to change that. */
export type PanelWidth = { expanded: boolean; onExpandedChange: (expanded: boolean) => void };

/**
 * The header button that widens a side panel to the whole window, hiding the main
 * panel, and brings it back. It goes first among the header's buttons on the right.
 */
export function ExpandButton({ expanded, onExpandedChange }: PanelWidth) {
  const label = expanded ? "Collapse panel" : "Expand panel";
  return (
    <Tooltip content={label}>
      <ToolbarButton aria-label={label} onClick={() => onExpandedChange(!expanded)}>
        {expanded ? <MinimizeIcon /> : <MaximizeIcon />}
      </ToolbarButton>
    </Tooltip>
  );
}

/** The top line of an open task: previous and next, where it lives, follow and close. */
export function TaskBar({
  path,
  open,
  onClose,
  width,
  className,
}: {
  path: ReactNode;
  /** The screen with the task's agent chat, where the kit has one. */
  open?: ScreenPath;
  onClose?: () => void;
  /** Where the bar heads a side panel that can fill the window. */
  width?: PanelWidth;
  className?: string;
}) {
  return (
    <header className={cn("flex items-center gap-1", className)}>
      <Toolbar aria-label="Navigate tasks">
        <ToolbarButton aria-label="Previous task">
          <ChevronUpIcon />
        </ToolbarButton>
        <ToolbarButton aria-label="Next task">
          <ChevronDownIcon />
        </ToolbarButton>
      </Toolbar>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted">
        <FolderIcon className="shrink-0" />
        <span className="truncate">{path}</span>
      </span>
      <Toolbar aria-label="Task actions" className="ml-auto">
        {width ? <ExpandButton {...width} /> : null}
        {open ? (
          <Tooltip content="Open task">
            <ToolbarButton render={<ScreenLink to={open} />} aria-label="Open task">
              <ArrowUpRightIcon />
            </ToolbarButton>
          </Tooltip>
        ) : null}
        <Tooltip content="Add followers">
          <ToolbarButton aria-label="Add followers">
            <UserPlusIcon />
          </ToolbarButton>
        </Tooltip>
        <Tooltip content="Close">
          <ToolbarButton aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </ToolbarButton>
        </Tooltip>
      </Toolbar>
    </header>
  );
}

/** A side panel's top line: its name, then its icon buttons on the right. */
export function PanelHeader({
  title,
  actions,
  width,
}: {
  title: string;
  actions?: ReactNode;
  /** Where the panel can fill the window: the expand button goes first. */
  width?: PanelWidth;
}) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-pad">
      <h2 className="text-sm font-semibold">{title}</h2>
      {actions || width ? (
        <Toolbar aria-label={`${title} actions`} className="ml-auto">
          {width ? <ExpandButton {...width} /> : null}
          {actions}
        </Toolbar>
      ) : null}
    </header>
  );
}

/** A divider between header controls. */
export function HeaderDivider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-separator" />;
}
