import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { changedFiles, diffs } from "@/catalog/changes";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { ChangesList, DiffView, diffStats } from "@/ui/diff";
import { ArrowDownIcon, ArrowUpIcon } from "@/ui/icons";
import { SegmentedControl } from "@/ui/segmented";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/diff")({ component: DiffPage });

function DiffPage() {
  const [path, setPath] = useState(changedFiles[0]?.path ?? "");
  const [mode, setMode] = useState("unified");
  const view = useRef<HTMLDivElement>(null);
  const hunks = diffs[path] ?? [];
  const stats = diffStats(hunks);

  // F7 / Shift+F7 in IntelliJ: move focus to the next or previous change.
  const jump = (dir: 1 | -1) => {
    const heads = [...(view.current?.querySelectorAll<HTMLElement>("[data-hunk]") ?? [])];
    if (!heads.length) return;
    const at = heads.indexOf(document.activeElement as HTMLElement);
    const next = heads[(at + dir + heads.length) % heads.length] ?? heads[0];
    next?.focus();
    next?.scrollIntoView({ block: "nearest" });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "F7") return;
      e.preventDefault();
      jump(e.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Page title="Diff">
      <Section title="All Changes: pick a file, hover a line number and press + to comment">
        <div className="grid w-full min-w-0 gap-3">
          <ChangesList
            aria-label="Changed files"
            files={changedFiles}
            value={path}
            onValueChange={setPath}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 truncate font-mono text-xs">{path}</span>
            <span className="font-mono text-xs tabular-nums">
              <span className="text-diff-added">+{stats.added}</span>{" "}
              <span className="text-diff-removed">−{stats.removed}</span>
            </span>
            <div className="ml-auto flex items-center gap-1">
              <Tooltip content="Previous change" shortcut="shift+F7">
                <Button variant="ghost" icon aria-label="Previous change" onClick={() => jump(-1)}>
                  <ArrowUpIcon />
                </Button>
              </Tooltip>
              <Tooltip content="Next change" shortcut="F7">
                <Button variant="ghost" icon aria-label="Next change" onClick={() => jump(1)}>
                  <ArrowDownIcon />
                </Button>
              </Tooltip>
              <SegmentedControl
                aria-label="Diff view"
                value={mode}
                onValueChange={setMode}
                options={[
                  { value: "unified", label: "Unified" },
                  { value: "split", label: "Side-by-side" },
                ]}
              />
            </div>
          </div>
          <div ref={view}>
            <DiffView
              key={path}
              path={path}
              hunks={hunks}
              mode={mode === "split" ? "split" : "unified"}
              language={path.endsWith(".kts") || path.endsWith(".kt") ? "kotlin" : "text"}
              defaultComments={
                path.endsWith("Discount.kt")
                  ? [
                      {
                        line: "new:25",
                        author: "Mira Holm",
                        body: "Why not keep NONE as Discount(0)? The named argument adds nothing here.",
                      },
                    ]
                  : []
              }
              you="Tomás Rey"
            />
          </div>
        </div>
      </Section>
    </Page>
  );
}
