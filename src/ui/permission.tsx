import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Badge } from "./badge";
import { Button } from "./button";
import { cn, focusRing } from "./cn";
import { ChevronRightIcon, ShieldIcon } from "./icons";

export type PermissionDecision = "once" | "always" | "deny";

type PermissionRequestProps = {
  /** Who asks, like "Claude", with its logo. */
  agent: ReactNode;
  agentIcon?: ReactNode;
  /** What it wants to do, in plain words: "Run a command". */
  title: ReactNode;
  /** The exact command or path, shown in mono. */
  detail: string;
  /** Where it would run: the worktree or the environment. */
  where?: ReactNode;
  /** Text for "always": what that rule covers, like "npm commands in this task". */
  alwaysScope?: string;
  onDecision?: (decision: PermissionDecision) => void;
  className?: string;
};

const answered: Record<PermissionDecision, string> = {
  once: "Allowed once",
  always: "Always allowed",
  deny: "Denied",
};

// A request in the chat while the agent waits: what, where, and three answers.
// Long commands fold to one line. After an answer the card shrinks to a note.
export function PermissionRequest({
  agent,
  agentIcon,
  title,
  detail,
  where,
  alwaysScope,
  onDecision,
  className,
}: PermissionRequestProps) {
  const [decision, setDecision] = useState<PermissionDecision | null>(null);
  const decide = (d: PermissionDecision) => {
    setDecision(d);
    onDecision?.(d);
  };
  const long = detail.length > 60 || detail.includes("\n");

  // Once decided, the card folds into its one-line record instead of vanishing, so the
  // messages around it slide rather than jump.
  const box = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const to = el.offsetHeight;
    const from = height.current;
    height.current = to;
    if (!from || from === to) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timing = { duration: 280, easing: "cubic-bezier(.2,.7,.2,1)" };
    el.animate([{ height: `${from}px` }, { height: `${to}px` }], timing);
    el.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], {
      ...timing,
      delay: 80,
      fill: "backwards",
    });
  }, [decision]);

  return (
    <div ref={box} className="overflow-hidden">
      {decision ? (
        <output className={cn("flex items-center gap-1.5 text-xs text-muted", className)}>
          <ShieldIcon className={decision === "deny" ? "text-error" : "text-success"} />
          {answered[decision]}: <code className="truncate font-mono">{detail.split("\n")[0]}</code>
        </output>
      ) : (
        <section
          aria-label={`${typeof agent === "string" ? agent : "Agent"} asks for permission`}
          className={cn("grid gap-3 rounded-lg border border-warning bg-card p-4", className)}
        >
          <header className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex text-muted">{agentIcon ?? <ShieldIcon />}</span>
            <span className="font-semibold">{agent}</span>
            <span className="text-muted">wants to</span>
            <span className="font-semibold">{title}</span>
            <Badge tone="warning" className="ml-auto">
              Needs approval
            </Badge>
          </header>
          <Collapsible className="grid gap-1.5">
            <div className="flex min-w-0 items-start gap-1 rounded-md border border-code-block-border bg-code-block-bg px-2.5 py-2 font-mono text-xs leading-5">
              <span aria-hidden="true" className="text-muted select-none">
                $
              </span>
              {long ? (
                <>
                  <code className="min-w-0 flex-1 truncate in-data-open:hidden">
                    {detail.split("\n")[0]}
                  </code>
                  <CollapsiblePanel className="min-w-0 flex-1">
                    <code className="block whitespace-pre-wrap break-all">{detail}</code>
                  </CollapsiblePanel>
                </>
              ) : (
                <code className="min-w-0 flex-1 break-all">{detail}</code>
              )}
            </div>
            {long ? (
              <CollapsibleTrigger
                className={cn(
                  "group -ml-1 flex h-row items-center gap-0.5 justify-self-start rounded-sm pr-1.5 text-xs text-muted hover:bg-hover hover:text-fg",
                  focusRing,
                )}
              >
                <ChevronRightIcon className="group-data-open:rotate-90" />
                <span>
                  <span className="group-data-open:hidden">Show</span>
                  <span className="hidden group-data-open:inline">Hide</span> full command
                </span>
              </CollapsibleTrigger>
            ) : null}
          </Collapsible>
          {where ? <p className="text-xs text-muted">{where}</p> : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => decide("once")}>
              Allow once
            </Button>
            <Button
              onClick={() => decide("always")}
              title={alwaysScope ? `Allow ${alwaysScope}` : undefined}
            >
              {alwaysScope ? `Always allow ${alwaysScope}` : "Always allow"}
            </Button>
            <Button className="ml-auto" onClick={() => decide("deny")}>
              Deny
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
