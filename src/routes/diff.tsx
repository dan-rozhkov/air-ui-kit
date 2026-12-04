import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useRef, useState } from "react";
import { changedFiles, diffs } from "@/catalog/changes";
import { Page, Section } from "@/catalog/section";
import { Badge } from "@/ui/badge";
import {
  ChangesList,
  countDifferences,
  type DiffNote,
  DiffToolbar,
  DiffView,
  diffLanguage,
  useDiffNavigation,
} from "@/ui/diff";
import { FolderIcon, LockIcon, SparkleIcon } from "@/ui/icons";
import { ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/diff")({ component: DiffPage });

const SESSION = "Fix discount rounding";

const meta = (line: number, when: string): ReactNode => (
  <>
    <FolderIcon className="shrink-0" />
    shop-api · {SESSION} · Line {line} · {when}
  </>
);

const startNotes: Record<string, DiffNote[]> = {
  "src/main/kotlin/shop/cart/Discount.kt": [
    {
      id: "keep-none",
      line: "new:46",
      body: "Why not keep NONE as Discount(0)? The named argument adds nothing here.",
      meta: meta(46, "2 min ago"),
    },
  ],
};

function DiffPage() {
  const [path, setPath] = useState(changedFiles[0]?.path ?? "");
  const [mode, setMode] = useState<"unified" | "split">("split");
  const [collapse, setCollapse] = useState(true);
  const [aligned, setAligned] = useState(false);
  const [highlight, setHighlight] = useState<"words" | "lines">("words");
  const [notes, setNotes] = useState(startNotes);
  const view = useRef<HTMLDivElement>(null);
  const nav = useDiffNavigation(view);
  const hunks = diffs[path] ?? [];
  const index = changedFiles.findIndex((f) => f.path === path);
  const go = (dir: 1 | -1) => setPath(changedFiles[index + dir]?.path ?? path);
  const name = path.slice(path.lastIndexOf("/") + 1);

  return (
    <Page title="Diff">
      <Section title="Code review: side by side or unified, fold unchanged lines, hover a line number to leave a note">
        <div className="grid w-full min-w-0 gap-3">
          <ChangesList
            aria-label="Changed files"
            files={changedFiles.map((f) => ({ ...f, comments: notes[f.path]?.length }))}
            value={path}
            onValueChange={setPath}
          />
          <DiffToolbar
            differences={countDifferences(hunks)}
            onPrev={nav.prev}
            onNext={nav.next}
            onJumpToSource={() => {}}
            mode={mode}
            onModeChange={setMode}
            collapseUnchanged={collapse}
            onCollapseUnchangedChange={setCollapse}
            aligned={aligned}
            onAlignedChange={setAligned}
            highlight={highlight}
            onHighlightChange={setHighlight}
            files={{
              index: index + 1,
              total: changedFiles.length,
              onPrev: () => go(-1),
              onNext: () => go(1),
            }}
          >
            <Tooltip content="Go to Session">
              <ToolbarButton aria-label="Go to Session" className="w-auto gap-1.5 px-2">
                <SparkleIcon />
                Go to Session
              </ToolbarButton>
            </Tooltip>
          </DiffToolbar>
          <div ref={view} className="h-[560px] min-h-0">
            <DiffView
              key={path}
              path={path}
              hunks={hunks}
              mode={mode}
              aligned={aligned}
              highlight={highlight}
              collapseUnchanged={collapse}
              language={diffLanguage(path)}
              labels={
                mode === "split"
                  ? {
                      before: (
                        <>
                          <LockIcon className="shrink-0 text-muted" />
                          main
                          <span className="truncate text-muted">{path}</span>
                        </>
                      ),
                      after: "discount-rounding (Local)",
                    }
                  : { before: "Before", after: "Current" }
              }
              notes={notes[path] ?? []}
              onNotesChange={(next) => setNotes({ ...notes, [path]: next })}
              noteContext={(line) => (
                <>
                  <SparkleIcon className="shrink-0" />
                  <span className="text-fg">{SESSION}</span>
                  <Badge tone="info">In code review</Badge>
                  <span>· Line {line}</span>
                </>
              )}
              noteMeta={(line) => meta(line, "Now")}
              className="h-full"
            />
          </div>
          <p className="text-xs text-muted">
            {name}: F7 and Shift+F7 step through the changes, Alt+← and Alt+→ through the files.
          </p>
        </div>
      </Section>
    </Page>
  );
}
