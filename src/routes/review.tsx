import { createFileRoute } from "@tanstack/react-router";
import { ScreenLink, ScreenPage, type ScreenPath } from "@/catalog/screen";
import { useId, useState } from "react";
import { AgentMark, type AgentName } from "@/catalog/agents";
import { AirRail, currentUser, SideToolbar } from "@/catalog/air-shell";
import {
  AnsweredNote,
  AnswerList,
  AskActions,
  PanelHeader,
  type PanelWidth,
  Property,
  TaskBar,
  useAnswer,
} from "@/catalog/work";
import { Avatar } from "@/ui/avatar";
import { cn, focusRing } from "@/ui/cn";
import { DocumentIcon, MailIcon, SettingsIcon } from "@/ui/icons";
import { ReviewCard } from "@/ui/review-card";
import { StatusIcon, type WorkStatus } from "@/ui/status-icon";
import { type Column, DataTable } from "@/ui/table";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { ToolbarButton } from "@/ui/toolbar";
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

type Email = (typeof emails)[number];

const emailColumns: Column<Email>[] = [
  {
    key: "n",
    header: "#",
    width: "3rem",
    cell: (email) => <span className="text-muted tabular-nums">{email.n}</span>,
  },
  {
    key: "subject",
    header: "Subject",
    cell: (email) => (
      <span title={email.subject} className="block truncate">
        {email.subject}
      </span>
    ),
  },
  {
    key: "when",
    header: "Sent",
    cell: (email) => <span className="text-muted">{email.when}</span>,
  },
];

function EmailList() {
  return (
    <DataTable
      aria-label="Emails"
      columns={emailColumns}
      rows={emails}
      rowId={(email) => String(email.n)}
    />
  );
}

const verdicts = ["Approve and send", "Request changes"];

function TaskPanel() {
  const { answer, list } = useAnswer(verdicts);
  const [sent, setSent] = useState(false);
  return (
    <section
      aria-label="Task"
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <TaskBar path="shop-api / Emails" className="h-10 shrink-0 px-2" />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[760px] px-pad pt-10 pb-pad">
          <h2 className="text-lg font-semibold">Email buyers when an order is delayed</h2>
          <p className="mt-1 flex gap-3 text-xs text-muted">
            <span>Created Nov 28</span>
            <span>Updated 12m ago</span>
          </p>
          <p className="mt-3 text-sm text-pretty">
            Buyers write to support when a parcel slips and nobody tells them. Send a short sequence
            from the order service as soon as the carrier misses the date.
          </p>
          <dl className="mt-4 grid grid-cols-[128px_minmax(0,1fr)] text-sm">
            <Property label="Status" icon={<StatusIcon status={sent ? "progress" : "needs"} />}>
              {sent ? "In progress" : "Needs you"}
            </Property>
            <Property label="Assignee" icon={<AgentMark name="Claude" />}>
              Claude
            </Property>
            <Property label="Reviewer" icon={<Avatar name={currentUser} size="sm" />}>
              You
            </Property>
          </dl>
          <Tabs defaultValue="asks" className="mt-4">
            <TabsList>
              <TabsTab value="asks">
                Asks <span className="ml-1 text-muted">1</span>
              </TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="outcomes">
                Outcomes <span className="ml-1 text-muted">3</span>
              </TabsTab>
              <TabsTab value="workflow">Workflow</TabsTab>
            </TabsList>
            <TabsPanel value="asks" className="py-3 outline-none">
              <ReviewCard
                source={{ icon: <MailIcon />, label: "Order delay email sequence" }}
                kind="Deliverable review"
                kindIcon={<DocumentIcon />}
                title="Review: Order delay emails, 3-email sequence"
                description="Three emails for buyers whose order slips, from the first heads-up to the refund offer, in the voice guide's tone."
                actions={
                  sent ? (
                    <AnsweredNote agent="Claude" />
                  ) : (
                    <AskActions ready={answer !== null} onSubmit={() => setSent(true)} />
                  )
                }
              >
                <EmailList />
                <AnswerList {...list} other="What should change?" locked={sent} />
              </ReviewCard>
            </TabsPanel>
            <TabsPanel value="activity" className="py-3 text-sm text-muted">
              Claude wrote 3 emails · 12m ago
            </TabsPanel>
            <TabsPanel value="outcomes" className="py-3 text-sm text-muted">
              3 email drafts
            </TabsPanel>
            <TabsPanel value="workflow" className="py-3 text-sm text-muted">
              Draft → Review → Send
            </TabsPanel>
          </Tabs>
        </div>
      </div>
    </section>
  );
}

type Notice = {
  id: string;
  title: string;
  detail: string;
  status: WorkStatus;
  agent: AgentName;
  time: string;
  /** The screen that shows it, where the kit has one. */
  to?: ScreenPath;
};

const needsAction: Notice[] = [
  {
    id: "emails",
    title: "Check the delay email copy",
    detail: "Your review",
    status: "needs",
    agent: "Claude",
    time: "12m ago",
  },
  {
    id: "rule",
    title: "Pick where to round the discount",
    detail: "Your input",
    status: "needs",
    agent: "Claude",
    time: "36m ago",
    to: "/schedule",
  },
  {
    id: "timeout",
    title: "Cart API timeout fix is ready to merge",
    detail: "Mira Holm approved",
    status: "needs",
    agent: "Claude",
    time: "2h ago",
    to: "/inbox",
  },
];

const earlier: Notice[] = [
  {
    id: "suite",
    title: "Checkout test suite is running",
    detail: "38 of 52 passed so far",
    status: "progress",
    agent: "Codex",
    time: "1h ago",
  },
  {
    id: "ktor",
    title: "Ktor 3.2 upgrade is queued",
    detail: "Starts at 4:10 PM",
    status: "queued",
    agent: "Codex",
    time: "3h ago",
  },
];

/** A list of notifications under a small heading with its count. */
function NoticeList({ label, items }: { label: string; items: Notice[] }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="grid gap-1">
      <h3
        id={headingId}
        className="flex h-8 items-center gap-2 px-2.5 text-xs font-medium text-muted"
      >
        {label}
        <span className="tabular-nums">{items.length}</span>
      </h3>
      <ul className="grid gap-1">
        {items.map((item) => {
          const className = cn(
            "grid w-full grid-cols-[16px_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-0.5 rounded-md px-2.5 py-2 text-left hover:bg-hover",
            focusRing,
          );
          const content = (
            <>
              {/* The icon and the time sit on the title's line, one text line tall. */}
              <span className="row-span-2 flex h-lh items-center text-sm">
                <StatusIcon status={item.status} />
              </span>
              <span title={item.title} className="truncate text-sm">
                {item.title}
              </span>
              <span className="flex h-lh items-center text-sm">
                <span className="text-xs text-muted tabular-nums">{item.time}</span>
              </span>
              <span className="col-span-2 truncate text-xs text-muted">
                {item.agent} · {item.detail}
              </span>
            </>
          );
          return (
            <li key={item.id}>
              {item.to ? (
                <ScreenLink to={item.to} className={className}>
                  {content}
                </ScreenLink>
              ) : (
                <button type="button" className={className}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The right sidebar: what waits on you first, then what the agents did. */
function NotificationsPanel({ width }: { width: PanelWidth }) {
  return (
    <section
      aria-label="Notifications"
      className={cn(
        "flex w-[340px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel",
        width.expanded && "w-auto min-w-0 flex-1",
      )}
    >
      <PanelHeader
        title="Notifications"
        width={width}
        actions={
          <Tooltip content="Notification settings">
            <ToolbarButton aria-label="Notification settings">
              <SettingsIcon />
            </ToolbarButton>
          </Tooltip>
        }
      />
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-auto px-inset pb-2">
        <NoticeList label="Needs action" items={needsAction} />
        <NoticeList label="Earlier today" items={earlier} />
      </div>
    </section>
  );
}

function ReviewPage() {
  const [notices, setNotices] = useState(true);
  const [expanded, setExpanded] = useState(false);
  // A panel that closes comes back at its own width.
  const showNotices = (shown: boolean) => {
    setNotices(shown);
    if (!shown) setExpanded(false);
  };
  return (
    <ScreenPage title="Review screen" testId="review-screen">
      <AirRail active="inbox" />
      {/* Kept mounted while the notifications fill the window, so the answer stays picked. */}
      <div className={notices && expanded ? "hidden" : "contents"}>
        <TaskPanel />
      </div>
      {notices ? <NotificationsPanel width={{ expanded, onExpandedChange: setExpanded }} /> : null}
      <SideToolbar
        panel={{ label: "Task details", shown: false, onShownChange: () => {} }}
        notifications={{ shown: notices, onShownChange: showNotices }}
      />
    </ScreenPage>
  );
}
