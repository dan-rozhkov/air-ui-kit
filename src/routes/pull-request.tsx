import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AgentMark, type AgentName } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { ChangesPanel, Counts } from "@/catalog/changes-panel";
import {
  EmailCodeCapture,
  FaceIdCapture,
  PasskeySavedCapture,
  PasskeySettingsCapture,
  ShopCapture,
} from "@/catalog/evidence";
import {
  checks,
  guideSnippet,
  pr,
  prChangedFiles,
  prDiffs,
  prFiles,
  readingGuide,
  type Risk,
  testResults,
} from "@/catalog/pull-request";
import { ScreenPage } from "@/catalog/screen";
import { Avatar } from "@/ui/avatar";
import { Badge, type BadgeTone } from "@/ui/badge";
import { Button } from "@/ui/button";
import { type CodeLanguage, kindClass, tokenize } from "@/ui/code-block";
import { cn } from "@/ui/cn";
import { ArrowRightIcon, BranchIcon, ArrowUpRightIcon, MergeIcon, PlayIcon } from "@/ui/icons";
import { StatusIcon } from "@/ui/status-icon";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/pull-request")({ component: PullRequestPage });

// An agent's pull request after the merge: the checks and the reviewer's reading guide,
// the QA evidence, the code, and the discussion with its decision, approval and merge.

type Tab = "overview" | "evidence" | "changes" | "discussion";

/** A file path or a commit inside running text: the line's font and size on the quiet fill. */
function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-hover px-1 font-sans">{children}</code>;
}

// ---------- Header ----------

/** The state and branch with the actions, then the title as large as a task's in Tasks, then the task. */
function PrHeader() {
  return (
    <header className="shrink-0 px-pad pt-3 pb-2">
      <div className="-mr-1.5 flex h-control items-center gap-2 text-sm text-muted">
        <Badge tone="info" className="[&_svg]:size-3">
          <MergeIcon />
          Merged
        </Badge>
        <span className="flex min-w-0 items-center gap-1">
          <BranchIcon className="shrink-0" />
          <span className="truncate">air/passkey-sign-in</span>
          <ArrowRightIcon className="size-3 shrink-0" />
          <span>{pr.base}</span>
        </span>
        <span className="ml-auto flex items-center gap-1 text-fg">
          <Button variant="ghost">
            <PlayIcon />
            Preview
          </Button>
          <Toolbar aria-label="Pull request actions">
            <Tooltip content="Open on GitHub">
              <ToolbarButton aria-label="Open on GitHub">
                <ArrowUpRightIcon strokeWidth="1" />
              </ToolbarButton>
            </Tooltip>
          </Toolbar>
        </span>
      </div>
      <h2 className="mt-2 text-lg font-semibold text-balance">
        {pr.title} <span className="font-normal text-muted">#{pr.number}</span>
      </h2>
      <p className="mt-1 truncate text-sm text-muted">{pr.task}</p>
    </header>
  );
}

// ---------- Tabs ----------

/** The count after a tab's name, as in Inbox. */
function TabCount({ children }: { children: ReactNode }) {
  return <span className="ml-1 text-muted tabular-nums">{children}</span>;
}

// ---------- Overview: checks, auto-fix, reading guide ----------

/** One line for the checks; the list opens on demand, and the auto-fixed one says what happened. */
function Checks() {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Checks" className="grid gap-2">
      <div className="flex items-start gap-2">
        <span className="flex h-control items-center">
          <StatusIcon status="done" />
        </span>
        <p className="grid py-1.5 text-sm">
          <span className="font-medium">All {checks.length} checks passed</span>
          <span className="text-muted">
            Android 15 failed once; Coder fixed it in <Code>{pr.fix}</Code> and the re-run passed.
          </span>
        </p>
        <Button
          variant="ghost"
          className="ml-auto"
          aria-expanded={open}
          aria-controls="pr-check-list"
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide checks" : "Show checks"}
        </Button>
      </div>
      {open ? (
        <ul id="pr-check-list" className="ml-6 overflow-hidden rounded-lg border border-separator">
          {checks.map((check) => (
            <li
              key={check.name}
              data-state="passed"
              className="flex h-[calc(var(--ui-control)+4px)] items-center gap-2.5 border-b border-separator px-3 text-sm last:border-b-0"
            >
              <StatusIcon status="done" label="Passed" />
              <span className="truncate text-sm">{check.name}</span>
              <span className="ml-auto flex shrink-0 items-center gap-3">
                {check.name.includes("Android 15") ? (
                  <Badge tone="warning">Auto-fixed</Badge>
                ) : null}
                <span className="w-14 text-right text-muted tabular-nums">{check.time}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

const riskTone: Record<Risk, BadgeTone> = { High: "error", Medium: "warning", Low: "neutral" };

/** Lines of added code with their numbers, in the editor's diff colours. */
function AddedLines({
  start,
  lines,
  language = "ts",
  className,
}: {
  start: number;
  lines: string[];
  language?: CodeLanguage;
  className?: string;
}) {
  return (
    <pre
      className={cn(
        "overflow-x-auto bg-editor-bg font-mono text-xs leading-5 text-editor-fg",
        className,
      )}
    >
      <code className="grid min-w-max">
        {lines.map((line, i) => (
          <span key={i} className="flex bg-diff-inserted pr-3">
            <span className="w-10 shrink-0 pr-2 text-right text-editor-fg/75 select-none">
              {start + i}
            </span>
            <span className="w-4 shrink-0 text-diff-added select-none">+</span>
            <span className="whitespace-pre">
              {tokenize(line, language).map((t, j) => (
                <span key={j} className={kindClass[t.kind]}>
                  {t.text}
                </span>
              ))}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}

function ReviewerNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2 text-sm leading-relaxed">
      <span className="flex h-lh items-center">
        <AgentMark name="Codex" className="size-4.5" />
      </span>
      <p className="max-w-[720px] text-pretty">
        <span className="font-medium">Reviewer</span> {children}
      </p>
    </div>
  );
}

function ReadingGuide() {
  const [first] = readingGuide;
  return (
    <section aria-label="Reading guide" className="grid content-start gap-1">
      <h3 className="flex h-8 items-center text-sm font-medium">Reading guide</h3>
      <ol className="overflow-hidden rounded-lg border border-separator">
        {readingGuide.map((entry) => (
          <li key={entry.path} className="border-b border-separator last:border-b-0">
            <div className="flex h-[calc(var(--ui-control)+4px)] items-center gap-3 px-3 text-sm">
              <span className="truncate">{entry.path}</span>
              <span className="ml-auto flex shrink-0 items-center gap-3">
                <span className="whitespace-nowrap tabular-nums">
                  <span className="text-diff-added">{entry.stat.split(" ")[0]}</span>
                  {entry.stat.includes(" ") ? (
                    <span className="ml-1.5 text-diff-removed">{entry.stat.split(" ")[1]}</span>
                  ) : null}
                </span>
                <Badge tone={riskTone[entry.risk]} className="w-16 justify-center">
                  {entry.risk}
                </Badge>
              </span>
            </div>
            <div className="grid gap-2 px-3 pb-3">
              {entry === first ? (
                <AddedLines
                  start={guideSnippet.start}
                  lines={guideSnippet.lines}
                  className="rounded-sm border border-separator py-1"
                />
              ) : null}
              <ReviewerNote>{entry.note}</ReviewerNote>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------- Details: who wrote, reviewed and merged it ----------

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <dt className="text-xs text-muted">{label}</dt>
      {children}
    </div>
  );
}

/** A person or an agent on a line of their own, with their part in the PR at the end. */
function Who({ name, agent, children }: { name: string; agent?: AgentName; children?: ReactNode }) {
  return (
    <dd className="flex items-center gap-2 text-sm">
      {agent ? <AgentMark name={agent} /> : <Avatar name={name} size="sm" />}
      <span className="truncate">{name}</span>
      <span className="ml-auto shrink-0 text-muted">{children}</span>
    </dd>
  );
}

const totals = prFiles.reduce(
  (sum, f) => ({ added: sum.added + f.added, removed: sum.removed + f.removed }),
  { added: 0, removed: 0 },
);

/** A tab's content with the PR's details in a column on the right, or below when there is no room. */
function WithDetails({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <div className="grid gap-pad-lg @3xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">{children}</div>
        <aside
          aria-label="Details"
          className="@3xl:border-l @3xl:border-separator @3xl:py-1.5 @3xl:pl-pad-lg"
        >
          <dl className="grid gap-pad">
            <Detail label="Author">
              <Who name="Coder" agent="Claude">
                Claude
              </Who>
            </Detail>
            <Detail label="Reviewers">
              <Who name="Reviewer" agent="Codex">
                3 notes
              </Who>
              <Who name={pr.approver}>Approved</Who>
            </Detail>
            <Detail label="Merged by">
              <Who name={pr.approver}>
                <Code>{pr.followUp}</Code>
              </Who>
            </Detail>
            <Detail label="Changes">
              <dd className="flex items-center text-sm">
                {prFiles.length} files
                <span className="ml-auto">
                  <Counts {...totals} />
                </span>
              </dd>
            </Detail>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Overview() {
  return (
    <WithDetails>
      <div className="grid gap-pad-lg">
        <Checks />
        <ReadingGuide />
      </div>
    </WithDetails>
  );
}

// ---------- Evidence ----------

function Shot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="grid min-w-0 gap-1.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-separator bg-bg">
        {children}
      </div>
      <figcaption className="truncate text-xs text-muted">{label}</figcaption>
    </figure>
  );
}

/** The dark veil over a capture that plays or opens more. */
function Veil({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/55 text-white">
      {children}
    </div>
  );
}

function Evidence() {
  return (
    <ul aria-label="Captures" className="grid grid-cols-3 gap-x-3 gap-y-4">
      <li>
        <Shot label="Face ID sign-in completes on iOS 18">
          <FaceIdCapture />
        </Shot>
      </li>
      <li>
        <Shot label="New passkey is saved on the phone">
          <PasskeySavedCapture />
        </Shot>
      </li>
      <li>
        <Shot label="No passkey falls back to an email code">
          <EmailCodeCapture />
          <Veil>
            <PlayIcon className="size-8" />
          </Veil>
          <span className="absolute right-2 bottom-2 rounded-sm bg-black/70 px-1.5 text-xs text-white tabular-nums">
            0:21
          </span>
        </Shot>
      </li>
      <li>
        <Shot label="Settings lists each device's passkey">
          <PasskeySettingsCapture className="absolute top-3 left-3 w-[calc(100%-1.5rem)]" />
        </Shot>
      </li>
      <li>
        <Shot label="test-results.json">
          <pre className="absolute top-0 left-0 h-[200%] w-[200%] origin-top-left scale-50 bg-editor-bg p-5 font-mono text-sm leading-6 text-editor-fg">
            {testResults.split("\n").map((line, i) => (
              <span key={i} className="block">
                {tokenize(line, "json").map((t, j) => (
                  <span key={j} className={kindClass[t.kind]}>
                    {t.text}
                  </span>
                ))}
              </span>
            ))}
          </pre>
        </Shot>
      </li>
      <li>
        <Shot label={`All ${pr.captures} captures · iOS · Android · Safari · Chrome`}>
          <ShopCapture />
          <Veil>
            <span className="text-sm font-medium">+{pr.captures - 5}</span>
          </Veil>
        </Shot>
      </li>
    </ul>
  );
}

// ---------- Discussion ----------

function Message({
  who,
  agent,
  when,
  children,
}: {
  who: string;
  agent?: AgentName;
  when: string;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-2.5 gap-y-0.5">
      <span className="flex h-lh items-center text-sm">
        {agent ? <AgentMark name={agent} /> : <Avatar name={who} size="sm" />}
      </span>
      <p className="flex items-baseline gap-2 text-sm">
        <span className="font-medium">{who}</span>
        <span className="text-muted">{when}</span>
      </p>
      <p className="col-start-2 text-sm leading-relaxed text-pretty">{children}</p>
    </li>
  );
}

/** A review or merge event between the messages. */
function Event({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-2.5 text-sm">
      <span className="flex h-lh items-center justify-center">{icon}</span>
      <p>{children}</p>
    </li>
  );
}

function Discussion() {
  return (
    <WithDetails>
      <ol aria-label="Comments" className="grid max-w-[720px] gap-4">
        <Message who="Coder" agent="Claude" when="20m ago">
          <span className="font-medium">Decision:</span> no saved passkey falls back to the
          six-digit email code on every platform, not the old password form. The spec didn't cover
          it.
        </Message>
        <Message who="Reviewer" agent="Codex" when="12m ago">
          Review done: 3 notes, none blocking. Start with <Code>packages/auth/webauthn.ts</Code>;
          the Android cold-start failure was fixed in <Code>{pr.fix}</Code>. {pr.captures} QA
          captures attached.
        </Message>
        <Message who={pr.asker} when="8m ago">
          Can the email link sit under the passkey button on iOS too? It does on web.
        </Message>
        <Message who="Coder" agent="Claude" when="5m ago">
          Done in <Code>{pr.followUp}</Code>. iOS now matches web and Android, and QA re-captured
          the screen.
        </Message>
        <Event icon={<StatusIcon status="done" />}>
          <span className="font-medium">{pr.approver}</span>{" "}
          <span className="text-muted">approved these changes</span>
        </Event>
        <Event icon={<MergeIcon className="text-status-review" />}>
          <span className="font-medium">{pr.approver}</span>{" "}
          <span className="text-muted">
            merged <Code>{pr.followUp}</Code> into {pr.base} · squash
          </span>
        </Event>
      </ol>
    </WithDetails>
  );
}

// ---------- Screen ----------

function PullRequestPanel() {
  const [tab, setTab] = useState<Tab>("overview");
  const panel = "min-h-0 flex-1 overflow-auto py-3 outline-none";
  return (
    <section
      aria-label="Pull request"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <PrHeader />
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as Tab)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="shrink-0 px-pad">
          <TabsList aria-label="Pull request views">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="evidence">
              Evidence
              <TabCount>{pr.captures}</TabCount>
            </TabsTab>
            <TabsTab value="changes">
              Changes
              <TabCount>{prFiles.length}</TabCount>
            </TabsTab>
            <TabsTab value="discussion">
              Discussion
              <TabCount>4</TabCount>
            </TabsTab>
          </TabsList>
        </div>
        <TabsPanel value="overview" className={cn(panel, "px-pad")}>
          <Overview />
        </TabsPanel>
        <TabsPanel value="evidence" className={cn(panel, "px-pad")}>
          <Evidence />
        </TabsPanel>
        <TabsPanel value="changes" className="flex min-h-0 flex-1 flex-col pt-3 outline-none">
          <ChangesPanel
            files={prChangedFiles}
            diffs={prDiffs}
            defaultFile={prFiles[0]!.path}
            tree
          />
        </TabsPanel>
        <TabsPanel value="discussion" className={cn(panel, "px-pad")}>
          <Discussion />
        </TabsPanel>
      </Tabs>
    </section>
  );
}

function PullRequestPage() {
  return (
    <ScreenPage title="Pull request screen" testId="pull-request-screen" width={1240} height={860}>
      <AirRail active="tasks" />
      <PullRequestPanel />
      <SideToolbar />
    </ScreenPage>
  );
}
