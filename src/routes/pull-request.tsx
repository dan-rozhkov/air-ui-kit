import emailCodeShot from "@/catalog/evidence/email-code.webp";
import errorShot from "@/catalog/evidence/error.webp";
import faceIdShot from "@/catalog/evidence/face-id.webp";
import savePasskeyShot from "@/catalog/evidence/save-passkey.webp";
import settingsShot from "@/catalog/evidence/settings.webp";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AgentMark, type AgentName } from "@/catalog/agents";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import {
  type CheckState,
  checks,
  fixThread,
  guideSnippet,
  type PrFile,
  type PrStage,
  pr,
  prFiles,
  prStages,
  reached,
  readingGuide,
  type Risk,
  testResults,
} from "@/catalog/pull-request";
import { ScreenPage } from "@/catalog/screen";
import { Avatar } from "@/ui/avatar";
import { Badge, type BadgeTone } from "@/ui/badge";
import { Button } from "@/ui/button";
import { chipButtonClass } from "@/ui/chip";
import { type CodeLanguage, kindClass, tokenize } from "@/ui/code-block";
import { cn, focusRing } from "@/ui/cn";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookIcon,
  CheckIcon,
  ErrorIcon,
  FileIcon,
  ImageIcon,
  MergeIcon,
  PlayIcon,
  PullRequestIcon,
  RefreshIcon,
  VideoIcon,
  WrenchIcon,
} from "@/ui/icons";
import { SegmentedControl } from "@/ui/segmented";
import { StatusIcon } from "@/ui/status-icon";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/pull-request")({ component: PullRequestPage });

// An agent's pull request followed from the first written file to the merge: the code,
// the QA evidence, the CI checks with the auto-fix of a failed one, the reviewer's reading
// guide and the discussion. The history strip at the bottom moves the PR through it.

type Tab = "overview" | "evidence" | "decisions" | "changes" | "discussion";

/** The tab each point in the history opens on. */
const stageTab: Record<PrStage, Tab> = {
  written: "changes",
  evidence: "evidence",
  ci: "overview",
  failed: "overview",
  green: "overview",
  review: "overview",
  approved: "discussion",
  merged: "discussion",
};

const number = (value: number) => value.toLocaleString("en-US");

/** A small ring that turns while work runs; still when motion is reduced. */
function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-3.5 shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent motion-reduce:animate-none",
        className,
      )}
    />
  );
}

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

function PrHeader({ merged }: { merged: boolean }) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-separator pr-1.5 pl-pad">
      <Badge tone={merged ? "info" : "success"} className="[&_svg]:size-3">
        {merged ? <MergeIcon /> : <PullRequestIcon />}
        {merged ? "Merged" : "Open"}
      </Badge>
      <h2 className="truncate text-sm font-medium">
        PR #{pr.number}: {pr.title}
      </h2>
      <span className="flex shrink-0 items-center gap-1 text-xs text-muted">
        <ArrowRightIcon className="size-3" />
        <span className="font-mono">{pr.base}</span>
      </span>
      <span className="ml-auto flex items-center gap-1">
        <button type="button" className={cn(chipButtonClass, "rounded-full px-2")}>
          <PlayIcon />
          Preview
        </button>
        <Toolbar aria-label="Pull request actions">
          <Tooltip content="Open on GitHub">
            <ToolbarButton aria-label="Open on GitHub">
              <ArrowUpRightIcon strokeWidth="1" />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </span>
    </header>
  );
}

/** What the agent is doing now, on the task's line. */
const statusLine: Record<PrStage, { text: string; busy?: boolean }> = {
  written: { text: `${pr.files} files written` },
  evidence: { text: `${pr.captures} captures attached` },
  ci: { text: "CI running", busy: true },
  failed: { text: "Fixing a failed check", busy: true },
  green: { text: "Checks green" },
  review: { text: "Reviewing the diff", busy: true },
  approved: { text: "Approved · ready to merge" },
  merged: { text: "Merged into main" },
};

function TaskLine({ stage }: { stage: PrStage }) {
  const status = statusLine[stage];
  return (
    <div className="flex h-11 shrink-0 items-center gap-2 px-pad">
      <span className="truncate text-sm">{pr.task}</span>
      <output
        aria-label="Agent status"
        className="ml-auto flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-hover pr-2 pl-0.5 text-xs"
      >
        <AgentMark name="Claude" className="size-5" />
        {status.text}
        {status.busy ? (
          <Spinner className="size-3 text-muted" />
        ) : (
          <span className="grid size-3.5 place-items-center rounded-full bg-success text-panel">
            <CheckIcon className="size-2.5" strokeWidth="2.4" />
          </span>
        )}
      </output>
    </div>
  );
}

// ---------- Tabs ----------

/** The small count after a tab's name; `tone` colours it, `icon` leads it. */
function TabCount({
  children,
  tone,
  icon,
}: {
  children: ReactNode;
  tone?: "warning" | "error" | "success";
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "ml-1.5 inline-flex h-4.5 items-center gap-1 rounded-sm bg-hover px-1 text-xs font-medium tabular-nums",
        tone === "warning" && "text-warning",
        tone === "error" && "text-error",
        tone === "success" && "text-success",
        !tone && "text-muted",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

function OverviewCount({ stage }: { stage: PrStage }) {
  if (stage === "ci")
    return (
      <TabCount tone="warning" icon={<Spinner className="size-2.5" />}>
        8/9
      </TabCount>
    );
  if (stage === "failed")
    return (
      <TabCount tone="error" icon={<ErrorIcon className="size-3" />}>
        1
      </TabCount>
    );
  if (reached(stage, "green"))
    return (
      <TabCount tone="success" icon={<CheckIcon className="size-3" strokeWidth="2" />}>
        9
      </TabCount>
    );
  return null;
}

// ---------- Overview: checks, auto-fix, reading guide ----------

function checkState(stage: PrStage, index: number): CheckState {
  if (!reached(stage, "ci")) return "queued";
  if (index < checks.length - 1) return "passed";
  if (stage === "ci") return "running";
  if (stage === "failed") return "failed";
  return "passed";
}

function CheckMark({ state }: { state: CheckState }) {
  if (state === "passed") return <StatusIcon status="done" label="Passed" />;
  if (state === "failed")
    return (
      <>
        <ErrorIcon className="text-error" />
        <span className="sr-only">Failed</span>
      </>
    );
  if (state === "running")
    return (
      <span className="grid size-4 place-items-center">
        <Spinner className="size-3 text-status-progress" />
        <span className="sr-only">Running</span>
      </span>
    );
  return <StatusIcon status="queued" label="Queued" />;
}

function ChecksSummary({ stage }: { stage: PrStage }) {
  const [icon, title, detail] = !reached(stage, "ci")
    ? [<StatusIcon key="q" status="queued" />, "Checks queued", "start after QA"]
    : stage === "ci"
      ? [
          <Spinner key="s" className="size-3.5 text-status-progress" />,
          "Checks running",
          "8 of 9 passed",
        ]
      : stage === "failed"
        ? [<ErrorIcon key="e" className="text-error" />, "1 check failed", "8 of 9 passed"]
        : [<StatusIcon key="d" status="done" />, "All checks passed", "9 of 9"];
  return (
    <h3 className="flex h-8 items-center gap-2 text-sm">
      <span className="grid size-4 place-items-center">{icon}</span>
      <span className="font-medium">{title}</span>
      <span className="text-xs text-muted">{detail}</span>
    </h3>
  );
}

function ChecksList({ stage }: { stage: PrStage }) {
  return (
    <section aria-label="Checks" className="grid min-w-0 content-start gap-1">
      <ChecksSummary stage={stage} />
      <ul className="overflow-hidden rounded-md border border-separator">
        {checks.map((check, i) => {
          const state = checkState(stage, i);
          return (
            <li
              key={check.name}
              data-state={state}
              className={cn(
                "flex h-row items-center gap-2 border-b border-separator px-2.5 last:border-b-0",
                state === "failed" && "bg-badge-error text-badge-error-fg",
              )}
            >
              <CheckMark state={state} />
              <span className="truncate text-sm">{check.name}</span>
              <span
                className={cn(
                  "ml-auto font-mono text-xs text-muted tabular-nums",
                  state === "failed" && "text-badge-error-fg",
                )}
              >
                {state === "running"
                  ? "running"
                  : state === "queued"
                    ? "queued"
                    : state === "failed"
                      ? "3m 02s"
                      : check.time}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-xs text-muted">All required for merge, set in .air/config.yml</p>
    </section>
  );
}

function FixThread({ stage }: { stage: PrStage }) {
  const fixed = reached(stage, "green");
  const steps = fixed ? fixThread : fixThread.slice(0, 3);
  return (
    <section aria-label="Auto-fix thread" className="grid min-w-0 content-start gap-2">
      <h3 className="flex h-8 items-center gap-2 text-sm">
        <WrenchIcon className="text-muted" />
        <span className="font-medium">Auto-fix thread</span>
        <Badge tone={fixed ? "success" : "warning"} busy={!fixed} className="ml-auto">
          {fixed ? "Fixed" : "Fixing"}
        </Badge>
      </h3>
      <ol className="grid gap-3">
        {steps.map((step) => (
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
      <ol className="overflow-hidden rounded-md border border-separator">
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

function Overview({ stage }: { stage: PrStage }) {
  if (reached(stage, "review")) return <ReadingGuide />;
  if (stage === "failed" || stage === "green")
    return (
      <div className="grid min-h-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-pad-lg">
        <ChecksList stage={stage} />
        <div className="-my-pad border-l border-separator py-pad pl-pad-lg">
          <FixThread stage={stage} />
        </div>
      </div>
    );
  return <ChecksList stage={stage} />;
}

// ---------- Changes ----------

function languageOf(file: PrFile): CodeLanguage {
  if (file.path.endsWith(".kt") || file.path.endsWith(".swift")) return "kotlin";
  return "ts";
}

function Changes() {
  const [selected, setSelected] = useState(prFiles[0]?.path);
  const file = prFiles.find((f) => f.path === selected) ?? prFiles[0];
  return (
    <div className="-m-pad grid h-[calc(100%+2*var(--spacing-pad))] grid-cols-[260px_minmax(0,1fr)]">
      <ul
        aria-label="Changed files"
        className="grid min-w-0 content-start overflow-hidden gap-0.5 border-r border-separator p-1"
      >
        {prFiles.map((f) => (
          <li key={f.path} className="min-w-0">
            <button
              type="button"
              aria-pressed={f.path === file?.path}
              title={f.path}
              onClick={() => setSelected(f.path)}
              className={cn(
                "flex h-row w-full items-center gap-2 rounded-sm px-2 text-left text-xs hover:bg-hover aria-pressed:bg-selection",
                focusRing,
              )}
            >
              <FileIcon className="shrink-0 text-muted" />
              <span className="min-w-0 truncate font-mono">{f.short}</span>
              <span className="ml-auto shrink-0">
                <Lines added={f.added} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {file ? (
        <section aria-label={file.path} className="flex min-w-0 flex-col">
          <h3 className="flex h-9 shrink-0 items-center border-b border-separator px-3 font-mono text-xs text-muted">
            {file.path}
          </h3>
          <AddedLines
            start={file.start}
            lines={file.lines}
            language={languageOf(file)}
            className="min-h-0 flex-1 py-1"
          />
        </section>
      ) : null}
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
        "absolute left-1/2 w-[120px] -translate-x-1/2 border border-popup-border",
        at === "top" ? "top-3 rounded-t-[14px]" : "bottom-3 rounded-b-[14px]",
      )}
    />
  );
}

function Shot({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <figure className="grid min-w-0 gap-1.5">
      <div className="relative h-40 overflow-hidden rounded-md border border-separator bg-bg">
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

function Evidence({ stage }: { stage: PrStage }) {
  if (!reached(stage, "evidence"))
    return (
      <p className="grid h-full place-items-center text-sm text-muted">
        QA attaches captures once the code is written.
      </p>
    );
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
            <span className="text-lg font-semibold">+{pr.captures - 5}</span>
          </Veil>
        </Shot>
      </li>
    </ul>
  );
}

// ---------- Decisions ----------

function Decisions({ stage }: { stage: PrStage }) {
  const decided = reached(stage, "approved");
  return (
    <section aria-label="Decisions" className="grid max-w-[720px] gap-2">
      <article className="grid gap-1.5 rounded-md border border-separator p-pad">
        <header className="flex items-center gap-2">
          <h3 className="text-sm font-medium">Keep the email code when a device has no passkey</h3>
          <Badge tone={decided ? "success" : "warning"} className="ml-auto">
            {decided ? "Decided" : "Waiting on you"}
          </Badge>
        </header>
        <p className="text-sm text-pretty text-muted">
          The spec didn't say what happens when a saved passkey is gone. The coder kept the
          six-digit email code as the fallback on every platform rather than the old password form.
        </p>
        {decided ? (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Avatar name={pr.approver} size="sm" /> {pr.approver} agreed · 6 min ago
          </p>
        ) : null}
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

function Discussion({ stage, onMerge }: { stage: PrStage; onMerge: () => void }) {
  if (!reached(stage, "approved"))
    return (
      <p className="grid h-full place-items-center text-sm text-muted">
        No comments yet. The reviewer posts here when the review is done.
      </p>
    );
  const merged = stage === "merged";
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
        aria-label={merged ? "Merged" : "Merge"}
        className="mt-auto flex items-center gap-3 rounded-md border border-separator p-pad"
      >
        {merged ? <MergeIcon className="text-status-review" /> : <StatusIcon status="done" />}
        <span className="grid">
          <span className="text-sm font-medium">
            {merged ? "Merged into main" : "Ready to merge"}
          </span>
          <span className="text-xs text-muted">
            {merged
              ? `${pr.approver} merged ${pr.followUp} on GitHub · squash`
              : "9 of 9 checks · 1 approval"}
          </span>
        </span>
        {merged ? null : (
          <Button variant="primary" className="ml-auto" onClick={onMerge}>
            Merge
          </Button>
        )}
      </section>
    </div>
  );
}

// ---------- History ----------

function History({ stage, onStage }: { stage: PrStage; onStage: (stage: PrStage) => void }) {
  return (
    <footer className="flex h-12 shrink-0 items-center gap-3 border-t border-separator px-pad">
      <span className="text-xs text-muted">History</span>
      <SegmentedControl
        aria-label="PR history"
        value={stage}
        onValueChange={(value) => onStage(value as PrStage)}
        options={prStages.map((s) => ({ value: s.value, label: s.label }))}
      />
    </footer>
  );
}

// ---------- Screen ----------

function PullRequestPanel() {
  const [stage, setStage] = useState<PrStage>("written");
  const [tab, setTab] = useState<Tab>(stageTab.written);
  const moveTo = (next: PrStage) => {
    setStage(next);
    setTab(stageTab[next]);
  };
  const evidence = reached(stage, "evidence") ? pr.captures : 0;
  const decisions = reached(stage, "approved") ? 0 : 1;
  const comments = reached(stage, "approved") ? 3 : 0;
  const panel = "min-h-0 flex-1 overflow-auto p-pad outline-none";
  return (
    <section
      aria-label="Pull request"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <PrHeader merged={stage === "merged"} />
      <TaskLine stage={stage} />
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as Tab)}
        className="mx-pad mb-pad flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
      >
        <div className="shrink-0 border-b border-separator p-2">
          <TabsList variant="pill" aria-label="Pull request views">
            <TabsTab value="overview">
              Overview
              <OverviewCount stage={stage} />
            </TabsTab>
            <TabsTab value="evidence">
              Evidence
              <TabCount>{evidence}</TabCount>
            </TabsTab>
            <TabsTab value="decisions">
              Decisions
              <TabCount>{decisions}</TabCount>
            </TabsTab>
            <TabsTab value="changes">
              Changes
              <TabCount>{pr.files}</TabCount>
            </TabsTab>
            <TabsTab value="discussion">
              Discussion
              <TabCount>{comments}</TabCount>
            </TabsTab>
          </TabsList>
        </div>
        <TabsPanel value="overview" className={panel}>
          <Overview stage={stage} />
        </TabsPanel>
        <TabsPanel value="evidence" className={panel}>
          <Evidence stage={stage} />
        </TabsPanel>
        <TabsPanel value="decisions" className={panel}>
          <Decisions stage={stage} />
        </TabsPanel>
        <TabsPanel value="changes" className={cn(panel, "overflow-hidden")}>
          <Changes />
        </TabsPanel>
        <TabsPanel value="discussion" className={panel}>
          <Discussion stage={stage} onMerge={() => moveTo("merged")} />
        </TabsPanel>
      </Tabs>
      <History stage={stage} onStage={moveTo} />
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
