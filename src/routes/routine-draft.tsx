import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AgentMark } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { HeaderDivider } from "@/catalog/work";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { CheckIcon, ClockIcon, CommentIcon, FolderIcon, PencilIcon, SplitIcon } from "@/ui/icons";
import { PromptInput } from "@/ui/prompt";
import { StepList } from "@/ui/step-flow";
import { DisplayText } from "@/ui/display-text";

export const Route = createFileRoute("/routine-draft")({ component: RoutineDraftPage });

/** A message you sent: a quiet bubble on the right. */
function YouSaid({ children }: { children: ReactNode }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[70%] rounded-lg bg-hover px-3 py-1.5 text-sm">{children}</p>
    </div>
  );
}

/** What the agent answered: its mark, then plain text and anything it attached. */
function ClaudeSaid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 text-sm">
      <span className="flex h-lh items-center">
        <AgentMark name="Claude" />
      </span>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}

const draftSteps = [
  { icon: <ClockIcon />, title: "Every weekday at 9:00 AM CET" },
  { icon: <PencilIcon />, title: "Fix what it can", end: "Claude" },
  { icon: <SplitIcon />, title: "Review and choose one outcome", end: "2 outcomes" },
  { icon: <CommentIcon />, title: "Post the result", end: "#shop-api-bugs" },
];

/** The routine the agent sketched: steps, then save or drop it. Saving runs nothing. */
function RoutineDraft() {
  const [state, setState] = useState<"draft" | "saved" | "dropped">("draft");
  if (state === "dropped") {
    return <p className="text-muted">You dropped the routine sketch.</p>;
  }
  return (
    <article
      aria-label="Daily bug sweep"
      className="grid max-w-md gap-3 rounded-lg border border-separator bg-card p-3"
    >
      <header className="-my-0.5 flex items-center gap-2">
        <h3 className="text-sm font-medium">Daily bug sweep</h3>
        {state === "saved" ? (
          <Badge tone="success" className="ml-auto">
            Saved as a draft
          </Badge>
        ) : (
          <span className="ml-auto text-xs text-muted">Routine</span>
        )}
      </header>
      <StepList aria-label="Routine steps" steps={draftSteps} className="gap-1" />
      <footer className="flex items-center gap-2 border-t border-separator pt-3">
        {state === "saved" ? (
          <>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <CheckIcon className="text-success" />
              Nothing runs until you turn it on.
            </span>
            <Button className="ml-auto">Open routine</Button>
          </>
        ) : (
          <>
            <span className="text-xs text-muted">Saves a draft. Nothing runs.</span>
            <Button
              variant="ghost"
              className="ml-auto min-w-0 px-2.5"
              onClick={() => setState("dropped")}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setState("saved")}>
              Save routine
            </Button>
          </>
        )}
      </footer>
    </article>
  );
}

function Conversation() {
  const [followUps, setFollowUps] = useState<string[]>([]);
  return (
    <section
      aria-label="Chat"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-separator px-3">
        <span className="flex items-center gap-1.5 pl-1 text-sm text-muted">
          <FolderIcon />
          shop-api
        </span>
        <HeaderDivider />
        <h2 className="text-sm font-medium">Morning check of #shop-api-bugs</h2>
      </header>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-3xl gap-6 px-6 py-8">
          <YouSaid>Anything new in #shop-api-bugs? Fix what you can.</YouSaid>
          <ClaudeSaid>
            <p>
              Two new reports. I fixed the coupon that applied twice on reload (PR #342, tests pass)
              and answered the refund rounding question in the thread.
            </p>
            <p>
              You've asked this every morning this week, so a routine could check #shop-api-bugs
              each weekday at 9:00 AM. Want me to sketch it?
            </p>
          </ClaudeSaid>
          <YouSaid>Yes, sketch it.</YouSaid>
          <ClaudeSaid>
            <p>Here it is. Change any step before you save it.</p>
            <RoutineDraft />
          </ClaudeSaid>
          {followUps.map((text, i) => (
            <YouSaid key={i}>{text}</YouSaid>
          ))}
        </div>
      </div>
      <div className="mx-auto w-full max-w-3xl px-6 pb-4">
        <PromptInput
          aria-label="Message"
          placeholder="Ask Claude, @ for files, / for commands"
          triggers={[]}
          onSubmit={(text) => setFollowUps((list) => [...list, text])}
        />
      </div>
    </section>
  );
}

function RoutineDraftPage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-lg font-semibold">
        <DisplayText>Routine draft screen</DisplayText>
      </h1>
      <div className="overflow-x-auto">
        <div
          data-testid="routine-draft-screen"
          className="flex h-[860px] w-[1480px] gap-2 rounded-lg bg-bg p-2"
        >
          <AirRail active="tasks" />
          <Conversation />
          <SideToolbar panel={{ label: "Details", shown: false, onShownChange: () => {} }} />
        </div>
      </div>
    </div>
  );
}
