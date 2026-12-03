import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AgentMark } from "@/catalog/agents";
import { AirMark, AirRail, currentUser, SideToolbar } from "@/catalog/air-shell";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  DocumentIcon,
  FolderIcon,
  MailIcon,
  SettingsIcon,
  UserPlusIcon,
} from "@/ui/icons";
import { NotchPanel } from "@/ui/notch";
import { ReviewCard } from "@/ui/review-card";
import { StatusIcon } from "@/ui/status-icon";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/review")({ component: ReviewPage });

const emails = [
  {
    n: 1,
    subject: "Your order is running a little late",
    when: "When the carrier misses the date",
  },
  {
    n: 2,
    subject: "Still on its way: here's the new date",
    when: "2 days later, if not delivered",
  },
  { n: 3, subject: "Sorry for the wait. Want a refund?", when: "5 days late" },
];

function Property({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <dt className="flex h-8 items-center text-muted">{label}</dt>
      <dd className="flex h-8 min-w-0 items-center gap-2">{children}</dd>
    </div>
  );
}

function EmailList() {
  return (
    <ol
      aria-label="Emails"
      className="divide-y divide-separator rounded-md border border-separator"
    >
      {emails.map((email) => (
        <li key={email.n} className="flex h-11 items-center gap-3 px-3 text-sm">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-hover text-xs text-muted tabular-nums">
            {email.n}
          </span>
          <span className="min-w-0 truncate">{email.subject}</span>
          <span className="ml-auto shrink-0 text-xs text-muted">{email.when}</span>
        </li>
      ))}
    </ol>
  );
}

function TaskPanel() {
  return (
    <section
      aria-label="Task"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-12 shrink-0 items-center gap-1 px-2">
        <Toolbar aria-label="Navigate tasks">
          <ToolbarButton aria-label="Previous task">
            <ChevronUpIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Next task">
            <ChevronDownIcon />
          </ToolbarButton>
        </Toolbar>
        <span className="flex items-center gap-1.5 text-sm text-muted">
          <FolderIcon />
          shop-api / Emails
        </span>
        <Toolbar aria-label="Task actions" className="ml-auto">
          <Tooltip content="Add followers">
            <ToolbarButton aria-label="Add followers">
              <UserPlusIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Close">
            <ToolbarButton aria-label="Close">
              <CloseIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[760px] px-pad pt-[136px] pb-pad">
          <h2 className="text-xl font-semibold">Email buyers when an order is delayed</h2>
          <p className="mt-1 flex gap-3 text-xs text-muted">
            <span>Created Nov 28</span>
            <span>Updated 12 min ago</span>
          </p>
          <p className="mt-3 text-sm text-pretty">
            Buyers write to support when a parcel slips and nobody tells them. Send a short sequence
            from the order service as soon as the carrier misses the date.
          </p>
          <dl className="mt-4 grid grid-cols-[128px_minmax(0,1fr)] text-sm">
            <Property label="Status">
              <StatusIcon status="review" />
              For review
            </Property>
            <Property label="Assignee">
              <AgentMark name="Claude" />
              Claude
            </Property>
            <Property label="Reviewer">
              <Avatar name={currentUser} size="sm" />
              You
            </Property>
          </dl>
          <Tabs defaultValue="asks" className="mt-6">
            <TabsList variant="pill" aria-label="Task sections">
              <TabsTab value="asks">
                Asks <span className="ml-1.5 text-muted">1</span>
              </TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="outcomes">
                Outcomes <span className="ml-1.5 text-muted">3</span>
              </TabsTab>
            </TabsList>
            <TabsPanel value="asks" className="pt-3 outline-none">
              <ReviewCard
                source={{ icon: <MailIcon />, label: "Order delay email sequence" }}
                kind="Deliverable review"
                kindIcon={<DocumentIcon />}
                title="Review: Order delay emails, 3-email sequence"
                description="Three emails for buyers whose order slips, from the first heads-up to the refund offer, in the voice guide's tone."
                actions={
                  <>
                    <Button>Request changes</Button>
                    <Button variant="primary">Approve</Button>
                  </>
                }
              >
                <EmailList />
              </ReviewCard>
            </TabsPanel>
            <TabsPanel value="activity" className="pt-3 text-sm text-muted">
              Claude wrote 3 emails · 12 min ago
            </TabsPanel>
            <TabsPanel value="outcomes" className="pt-3 text-sm text-muted">
              3 email drafts
            </TabsPanel>
          </Tabs>
        </div>
      </div>
    </section>
  );
}

const needsAction = [
  {
    id: "emails",
    title: "Check the delay email copy",
    detail: "Your review",
    status: "review" as const,
  },
  {
    id: "rule",
    title: "Pick a rounding rule for refunds",
    detail: "Your input",
    status: "needs" as const,
  },
];

/** The Mac menu bar with the notch and the panel that drops from it. */
function MenuBar() {
  return (
    <div
      data-theme="dark"
      className="relative flex h-8 shrink-0 items-center gap-5 bg-black px-4 text-xs text-fg"
    >
      <span className="font-semibold">Air</span>
      {["File", "Edit", "View", "Window", "Help"].map((item) => (
        <span key={item}>{item}</span>
      ))}
      <span className="ml-auto tabular-nums">Thu Dec 3 2:20 PM</span>
      <div className="absolute top-0 left-1/2 z-30 -translate-x-1/2">
        <NotchPanel
          title="Needs action"
          items={needsAction}
          start={<AirMark className="size-4.5 text-fg" />}
          end={
            <>
              <Button variant="ghost" icon aria-label="Open Air" className="text-muted">
                <ArrowUpRightIcon />
              </Button>
              <Button variant="ghost" icon aria-label="Settings" className="text-muted">
                <SettingsIcon />
              </Button>
            </>
          }
        />
      </div>
    </div>
  );
}

function ReviewPage() {
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-lg font-semibold">Review screen</h1>
      <div className="overflow-x-auto">
        <div
          data-testid="review-screen"
          className="flex h-[920px] w-[1480px] flex-col overflow-hidden rounded-lg bg-bg"
        >
          <MenuBar />
          <div className="flex min-h-0 flex-1 gap-2 p-2">
            <AirRail active="inbox" />
            <TaskPanel />
            <SideToolbar panel={{ label: "Task details", shown: false, onShownChange: () => {} }} />
          </div>
        </div>
      </div>
    </div>
  );
}
