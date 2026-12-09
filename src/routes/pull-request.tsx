import emailCodeShot from "@/catalog/evidence/email-code.webp";
import errorShot from "@/catalog/evidence/error.webp";
import faceIdShot from "@/catalog/evidence/face-id.webp";
import savePasskeyShot from "@/catalog/evidence/save-passkey.webp";
import settingsShot from "@/catalog/evidence/settings.webp";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AgentMark, type AgentName } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { ChangesPanel } from "@/catalog/changes-panel";
import {
  checks,
  fixThread,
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
import {
  ArrowRightIcon,
  BranchIcon,
  ArrowUpRightIcon,
  BookIcon,
  CheckIcon,
  ErrorIcon,
  FileIcon,
  ImageIcon,
  MergeIcon,
  PlayIcon,
  RefreshIcon,
  VideoIcon,
  WrenchIcon,
} from "@/ui/icons";
import { StatusIcon } from "@/ui/status-icon";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/pull-request")({ component: PullRequestPage });

// An agent's pull request after the merge: the CI checks with the auto-fix of a failed
// one, the reviewer's reading guide, the QA evidence, the code and the discussion.

type Tab = "overview" | "evidence" | "decisions" | "changes" | "discussion";

const number = (value: number) => value.toLocaleString("en-US");

/** A file path, a commit or an error name inside running text. */
function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-sm bg-hover px-1 font-mono text-xs">{children}</code>;
}

function Lines({ added, removed }: { added: number; removed?: number }) {
  return (
    <span className="font-mono text-xs whitespace-nowrap tabular-nums">
      <span className="text-diff-added">+{number(added)}</span>
      {removed ? <span className="ml-1 text-diff-removed">−{number(removed)}</span> : null}
    </span>
  );
}

// ---------- Header ----------

/** The top bar, then the title as large as a task's in Tasks, then the task and its status. */
function PrHeader() {
  return (
    <header className="shrink-0 px-pad pt-3 pb-3">
      <div className="-mr-1.5 flex h-control items-center gap-2 text-sm text-muted">
        <Badge tone="info" className="[&_svg]:size-3">
          <MergeIcon />
          Merged
        </Badge>
        <span className="flex min-w-0 items-center gap-1">
          <BranchIcon className="shrink-0" />
          <span className="truncate">air/passkey-sign-in</span>
          <ArrowRightIcon className="size-3 shrink-0" />
          <span className="font-mono text-xs">{pr.base}</span>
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
        PR #{pr.number}: {pr.title}
      </h2>
      <div className="mt-1 flex items-center gap-2">
        <span className="truncate text-sm text-muted">{pr.task}</span>
        <output
          aria-label="Agent status"
          className="ml-auto flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-hover pr-2 pl-0.5 text-xs"
        >
          <AgentMark name="Claude" className="size-5" />
          Merged into main
          <span className="grid size-3.5 place-items-center rounded-full bg-success text-panel">
            <CheckIcon className="size-2.5" strokeWidth="2.4" />
          </span>
        </output>
      </div>
    </header>
  );
}

// ---------- Tabs ----------

/** The count after a tab's name, as in Inbox. */
function TabCount({ children }: { children: ReactNode }) {
  return <span className="ml-1 text-muted tabular-nums">{children}</span>;
}

// ---------- Overview: checks, auto-fix, reading guide ----------

function ChecksList() {
  return (
    <section aria-label="Checks" className="grid min-w-0 content-start gap-1">
      <h3 className="flex h-8 items-center gap-2 text-sm">
        <StatusIcon status="done" />
        <span className="font-medium">All checks passed</span>
        <span className="text-xs text-muted">9 of 9</span>
      </h3>
      <ul className="overflow-hidden rounded-lg border border-separator">
        {checks.map((check) => (
          <li
            key={check.name}
            data-state="passed"
            className="flex h-10 items-center gap-2.5 border-b border-separator px-3 last:border-b-0"
          >
            <StatusIcon status="done" label="Passed" />
            <span className="truncate text-sm">{check.name}</span>
            <span className="ml-auto font-mono text-xs text-muted tabular-nums">{check.time}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-muted">All required for merge, set in .air/config.yml</p>
    </section>
  );
}

function FixThread() {
  return (
    <section aria-label="Auto-fix thread" className="grid min-w-0 content-start gap-2">
      <h3 className="flex h-8 items-center gap-2 text-sm">
        <WrenchIcon className="text-muted" />
        <span className="font-medium">Auto-fix thread</span>
        <Badge tone="success" className="ml-auto">
          Fixed
        </Badge>
      </h3>
      <ol className="grid gap-3">
        {fixThread.map((step) => (
          <li
            key={step.kind}
            className="grid grid-cols-[20px_minmax(0,1fr)] gap-2 text-sm leading-relaxed"
          >
            <span className="flex h-lh items-center justify-center">
              {step.kind === "failed" ? <ErrorIcon className="text-error" /> : null}
              {step.kind === "agent" || step.kind === "push" ? (
                <AgentMark name="Claude" className="size-4.5" />
              ) : null}
              {step.kind === "rerun" ? <RefreshIcon className="text-muted" /> : null}
              {step.kind === "passed" ? <StatusIcon status="done" /> : null}
            </span>
            <p className="text-pretty">
              {step.kind === "failed" ? (
                <>
                  <span className="font-medium">Device flows · Android 15</span> failed:{" "}
                  <Code>NoCredentialException</Code> on a cold start.
                </>
              ) : null}
              {step.kind === "agent" ? (
                <>
                  <span className="font-medium">Coder</span> {step.text}
                </>
              ) : null}
              {step.kind === "push" ? (
                <>
                  Pushed <Code>{pr.fix}</Code>: {step.text} <Lines added={14} removed={3} />
                </>
              ) : null}
              {step.kind === "rerun" ? <span className="text-muted">{step.text}</span> : null}
              {step.kind === "passed" ? step.text : null}
            </p>
          </li>
        ))}
      </ol>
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
            <span className="w-10 shrink-0 pr-2 text-right text-editor-line-number select-none">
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
      <p className="text-pretty">
        <span className="font-medium">Reviewer</span> {children}
      </p>
    </div>
  );
}

function ReadingGuide() {
  const [first] = readingGuide;
  return (
    <section aria-label="Reading guide" className="grid content-start gap-1">
      <h3 className="flex h-8 items-center gap-2 text-sm">
        <BookIcon className="text-muted" />
        <span className="font-medium">Reading guide</span>
        <span className="text-xs text-muted">· start with the high-risk file</span>
      </h3>
      <ol className="overflow-hidden rounded-lg border border-separator">
        {readingGuide.map((entry) => (
          <li key={entry.path} className="border-b border-separator last:border-b-0">
            <div className="flex h-row items-center gap-2 px-2.5">
              <Badge tone={riskTone[entry.risk]} className="w-15 justify-center">
                {entry.risk}
              </Badge>
              <span className="truncate font-mono text-xs">{entry.path}</span>
              <span className="truncate text-xs text-muted">{entry.why}</span>
              <span className="ml-auto font-mono text-xs whitespace-nowrap">
                <span className="text-diff-added">{entry.stat.split(" ")[0]}</span>
                {entry.stat.includes(" ") ? (
                  <span className="ml-1 text-diff-removed">{entry.stat.split(" ")[1]}</span>
                ) : null}
              </span>
            </div>
            <div className="grid gap-2.5 px-2.5 pb-2.5">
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

function Overview() {
  return (
    <div className="grid gap-pad-lg">
      <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-pad-lg">
        <ChecksList />
        <div className="border-l border-separator pl-pad-lg">
          <FixThread />
        </div>
      </div>
      <ReadingGuide />
    </div>
  );
}

// ---------- Evidence ----------

/** A phone capture from QA, shown at the top or the bottom of its tile. */
function PhoneCapture({ src, alt, at }: { src: string; alt: string; at: "top" | "bottom" }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={cn(
        "absolute left-1/2 w-[132px] -translate-x-1/2 border border-popup-border",
        at === "top" ? "top-3 rounded-t-[14px]" : "bottom-3 rounded-b-[14px]",
      )}
    />
  );
}

function Shot({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <figure className="grid min-w-0 gap-1.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-separator bg-bg">
        {children}
      </div>
      <figcaption className="flex items-center gap-1.5 text-xs text-muted [&_svg]:size-3.5 [&_svg]:shrink-0">
        {icon}
        <span className="truncate">{label}</span>
      </figcaption>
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
        <Shot label="Face ID sign-in completes on iOS 18" icon={<ImageIcon />}>
          <PhoneCapture
            src={faceIdShot}
            alt="System sheet asking to use Face ID to sign in with a passkey"
            at="bottom"
          />
        </Shot>
      </li>
      <li>
        <Shot label="New passkey saves to iCloud Keychain" icon={<ImageIcon />}>
          <PhoneCapture
            src={savePasskeyShot}
            alt="System sheet saving a passkey to iCloud Keychain"
            at="bottom"
          />
        </Shot>
      </li>
      <li>
        <Shot label="No passkey falls back to an email code" icon={<VideoIcon />}>
          <PhoneCapture
            src={emailCodeShot}
            alt="Screen asking for the code sent by email"
            at="top"
          />
          <Veil>
            <PlayIcon className="size-8" />
          </Veil>
          <span className="absolute right-2 bottom-2 rounded-sm bg-black/70 px-1.5 font-mono text-xs text-white">
            0:21
          </span>
        </Shot>
      </li>
      <li>
        <Shot label="Settings lists each device's passkey" icon={<ImageIcon />}>
          <img
            src={settingsShot}
            alt="Account settings page listing a saved passkey"
            loading="lazy"
            className="absolute top-3 left-3 w-[calc(100%-1.5rem)] rounded-t-sm border border-popup-border"
          />
        </Shot>
      </li>
      <li>
        <Shot label="test-results.json" icon={<FileIcon />}>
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
        <Shot
          label={`All ${pr.captures} captures · iOS · Android · Safari · Chrome`}
          icon={<ImageIcon />}
        >
          <PhoneCapture src={errorShot} alt="Sign-in screen with an error message" at="top" />
          <Veil>
            <span className="text-sm font-medium">+{pr.captures - 5}</span>
          </Veil>
        </Shot>
      </li>
    </ul>
  );
}

// ---------- Decisions ----------

function Decisions() {
  return (
    <section aria-label="Decisions" className="grid max-w-[720px] gap-2">
      <article className="grid gap-1.5 rounded-lg border border-separator p-pad">
        <header className="flex items-center gap-2">
          <h3 className="text-sm font-medium">Keep the email code when a device has no passkey</h3>
          <Badge tone="success" className="ml-auto">
            Decided
          </Badge>
        </header>
        <p className="text-sm text-pretty text-muted">
          The spec didn't say what happens when a saved passkey is gone. The coder kept the
          six-digit email code as the fallback on every platform rather than the old password form.
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Avatar name={pr.approver} size="sm" /> {pr.approver} agreed · 6 min ago
        </p>
      </article>
    </section>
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
        {agent ? <Badge>agent</Badge> : null}
        <span className="text-xs text-muted">{when}</span>
      </p>
      <p className="col-start-2 text-sm leading-relaxed text-pretty">{children}</p>
    </li>
  );
}

function Discussion() {
  return (
    <div className="flex h-full flex-col gap-4">
      <ol aria-label="Comments" className="grid gap-4">
        <Message who="Reviewer" agent="Codex" when="12 min ago">
          Review done: 3 notes, none blocking. Start with <Code>packages/auth/webauthn.ts</Code>;
          the Android cold-start failure was fixed in <Code>{pr.fix}</Code>. {pr.captures} QA
          captures attached.
        </Message>
        <Message who={pr.asker} when="8 min ago">
          Can the email link sit under the passkey button on iOS too? It does on web.
        </Message>
        <Message who="Coder" agent="Claude" when="5 min ago">
          Done in <Code>{pr.followUp}</Code>. iOS now matches web and Android, and QA re-captured
          the screen.
        </Message>
        <li className="flex items-center gap-2.5 text-sm">
          <span className="grid w-5 place-items-center">
            <StatusIcon status="done" />
          </span>
          <Avatar name={pr.approver} size="sm" />
          <span>
            <span className="font-medium">{pr.approver}</span>{" "}
            <span className="text-muted">approved these changes</span>
          </span>
        </li>
      </ol>
      <section
        aria-label="Merged"
        className="mt-auto flex items-center gap-3 rounded-lg border border-separator p-pad"
      >
        <MergeIcon className="text-status-review" />
        <span className="grid">
          <span className="text-sm font-medium">Merged into main</span>
          <span className="text-xs text-muted">
            {pr.approver} merged {pr.followUp} on GitHub · squash
          </span>
        </span>
      </section>
    </div>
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
            <TabsTab value="overview">
              Overview
              <TabCount>9/9</TabCount>
            </TabsTab>
            <TabsTab value="evidence">
              Evidence
              <TabCount>{pr.captures}</TabCount>
            </TabsTab>
            <TabsTab value="decisions">
              Decisions
              <TabCount>0</TabCount>
            </TabsTab>
            <TabsTab value="changes">
              Changes
              <TabCount>{prFiles.length}</TabCount>
            </TabsTab>
            <TabsTab value="discussion">
              Discussion
              <TabCount>3</TabCount>
            </TabsTab>
          </TabsList>
        </div>
        <TabsPanel value="overview" className={cn(panel, "px-pad")}>
          <Overview />
        </TabsPanel>
        <TabsPanel value="evidence" className={cn(panel, "px-pad")}>
          <Evidence />
        </TabsPanel>
        <TabsPanel value="decisions" className={cn(panel, "px-pad")}>
          <Decisions />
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
