import { createFileRoute } from "@tanstack/react-router";
import { MenuCheckboxItem, MenuGroup, MenuGroupLabel, MenuItemIndicator } from "@ui-sdk/react/menu";
import { Tree, TreeGroup, TreeItem, TreeItemIndicator, TreeItemLabel } from "@ui-sdk/react/tree";
import { type ReactNode, useRef, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { changedFiles, diffs } from "@/catalog/changes";
import { ScreenLink, ScreenPage } from "@/catalog/screen";
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/ui/alert-dialog";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import {
  type ChangedFile,
  countDifferences,
  type DiffHunk,
  type DiffNote,
  DiffToolbar,
  DiffView,
  diffLanguage,
  useDiffNavigation,
} from "@/ui/diff";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CollapseAllIcon,
  CommentIcon,
  DiffIcon,
  ExpandAllIcon,
  FileIcon,
  FolderIcon,
  LockIcon,
  MoreIcon,
  SparkleIcon,
} from "@/ui/icons";
import { Menu, MenuContent, MenuSeparator, MenuTrigger } from "@/ui/menu";
import { popupItem } from "@/ui/popup";
import { ToolbarButton } from "@/ui/toolbar";
import { Toolbar } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/code-review")({ component: CodeReviewPage });

// An Air code review of the agent's work: the files in scope on the left, IntelliJ's
// diff on the right. Notes left on lines go back to the agent's session in one go.

const PROJECT = "shop-api";
const SESSION = "Fix discount rounding";
const BRANCH = "air/fix-discount-rounding";
const ROOT = "shop-api/";

// ---------- Scope: local changes and the branch's commits ----------

type Source = { id: string; message: string; when: string };

const LOCAL = "local";

const commits: Source[] = [
  { id: "a41c9e2", message: "Round discounts half up", when: "14m ago" },
  { id: "7d03b5f", message: "Add DiscountTest for the rounding cases", when: "22m ago" },
  { id: "c2e8f41", message: "Switch the tests to JUnit 5", when: "Yesterday" },
];

/** Which changes touch a file: made up from the path, so any sample file has a home. */
function sourcesOf(path: string): string[] {
  if (path.endsWith(".kts")) return ["7d03b5f", "c2e8f41"];
  if (path.includes("/test/")) return [LOCAL, "7d03b5f"];
  return [LOCAL, "a41c9e2"];
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function scopeLabel(scope: string[]) {
  const local = scope.includes(LOCAL);
  const n = scope.filter((id) => id !== LOCAL).length;
  if (local && n === 0) return "Local changes";
  if (local) return `Local + ${plural(n, "commit")}`;
  return plural(n, "commit");
}

const groupLabel = "flex h-row items-center px-2.5 text-xs font-medium text-muted";

/** The review's scope: a menu of local changes and commits, any of them checked. */
function ScopeMenu({
  scope,
  onScopeChange,
  className,
  children,
}: {
  scope: string[];
  onScopeChange: (scope: string[]) => void;
  className?: string;
  children?: ReactNode;
}) {
  const label = scopeLabel(scope);
  const toggle = (id: string, checked: boolean) => {
    const next = checked ? [...scope, id] : scope.filter((s) => s !== id);
    // A review needs something to review: the last checked item stays.
    if (next.length) onScopeChange(next);
  };
  const item = (id: string, text: ReactNode, end: ReactNode, name: string) => (
    <MenuCheckboxItem
      key={id}
      value={id}
      label={name}
      aria-label={name}
      checked={scope.includes(id)}
      onCheckedChange={(checked) => toggle(id, checked)}
      closeOnSelect={false}
      className={cn(popupItem, "gap-2")}
    >
      <MenuItemIndicator keepMounted className="flex w-4 justify-center data-unchecked:invisible">
        <CheckIcon />
      </MenuItemIndicator>
      <span className="flex min-w-0 flex-1 items-baseline gap-2 truncate">{text}</span>
      <span className="ml-6 shrink-0 text-xs text-muted">{end}</span>
    </MenuCheckboxItem>
  );
  return (
    <Menu>
      <MenuTrigger aria-label={`Review scope: ${label}`} className={className}>
        {children ?? label}
      </MenuTrigger>
      <MenuContent align="start" className="min-w-96">
        <MenuGroup>
          <MenuGroupLabel className={groupLabel}>Uncommitted</MenuGroupLabel>
          {item(LOCAL, "Local changes", "Not committed", "Local changes")}
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel className={groupLabel}>{BRANCH} · Committed</MenuGroupLabel>
          {commits.map((c) =>
            item(
              c.id,
              <>
                <span className="shrink-0 font-mono text-xs text-muted">{c.id}</span>
                <span className="truncate">{c.message}</span>
              </>,
              c.when,
              `${c.id} ${c.message}`,
            ),
          )}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

// ---------- File tree ----------

type Node = {
  value: string;
  label: string;
  file?: ChangedFile;
  children?: Node[];
};

type Folder = { folders: Map<string, Folder>; files: ChangedFile[] };

/**
 * Files grouped by folder, folders first. A folder whose only child is another folder
 * joins it on one row, the way IntelliJ compacts middle packages: src/main/kotlin/shop/cart.
 */
function fileTree(files: ChangedFile[]): Node {
  const top: Folder = { folders: new Map(), files: [] };
  for (const file of files) {
    let folder = top;
    for (const part of file.path.split("/").slice(0, -1)) {
      let next = folder.folders.get(part);
      if (!next) {
        next = { folders: new Map(), files: [] };
        folder.folders.set(part, next);
      }
      folder = next;
    }
    folder.files.push(file);
  }
  const nodes = (folder: Folder, prefix: string): Node[] => [
    ...[...folder.folders].map(([name, sub]) => {
      let label = name;
      let path = `${prefix}${name}/`;
      let only = sub.files.length === 0 && sub.folders.size === 1 ? [...sub.folders][0] : undefined;
      while (only) {
        const [inner, innerSub] = only;
        label = `${label}/${inner}`;
        path = `${path}${inner}/`;
        sub = innerSub;
        only = sub.files.length === 0 && sub.folders.size === 1 ? [...sub.folders][0] : undefined;
      }
      return { value: path, label, children: nodes(sub, path) };
    }),
    ...folder.files.map((file) => ({
      value: file.path,
      label: file.path.slice(file.path.lastIndexOf("/") + 1),
      file,
    })),
  ];
  return { value: ROOT, label: PROJECT, children: nodes(top, "") };
}

function folderValues(node: Node): string[] {
  return node.children ? [node.value, ...node.children.flatMap(folderValues)] : [];
}

function fileOrder(node: Node): ChangedFile[] {
  return node.file ? [node.file] : (node.children ?? []).flatMap(fileOrder);
}

const statusColor = {
  modified: "text-link",
  added: "text-diff-added",
  deleted: "text-muted line-through",
};

function FileRows({
  nodes,
  viewed,
  notes,
}: {
  nodes: Node[];
  viewed: string[];
  notes: Record<string, DiffNote[]>;
}) {
  return nodes.map((node) => {
    const unviewed = node.file && !viewed.includes(node.value);
    const count = notes[node.value]?.length ?? 0;
    return (
      <TreeItem
        key={node.value}
        value={node.value}
        label={node.label}
        className="outline-none focus-visible:*:data-[slot=tree-label]:outline-1 focus-visible:*:data-[slot=tree-label]:-outline-offset-1 focus-visible:*:data-[slot=tree-label]:outline-focus"
      >
        <TreeItemLabel
          className={cn(
            "flex h-row cursor-default items-center gap-1 rounded-sm pr-2 select-none",
            "pl-[calc((var(--tree-level)-1)*1.25rem+0.25rem)] hover:bg-hover",
            "data-selected:bg-selection-inactive group-focus-within/tree:data-selected:bg-selection",
            "[&_svg]:shrink-0",
          )}
        >
          {node.children ? (
            <TreeItemIndicator className="flex text-muted data-expanded:rotate-90">
              <ChevronRightIcon />
            </TreeItemIndicator>
          ) : (
            // Where a folder has its chevron, a file not looked at yet has a blue dot.
            <span className="flex w-4 justify-center">
              {unviewed ? <span className="size-1.5 rounded-full bg-focus" /> : null}
            </span>
          )}
          <span className="flex text-muted">{node.file ? <FileIcon /> : <FolderIcon />}</span>
          <span className={cn("truncate", node.file && statusColor[node.file.status])}>
            {node.label}
          </span>
          {unviewed ? <span className="sr-only">, not viewed</span> : null}
          {count ? (
            <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-muted tabular-nums">
              <CommentIcon className="size-3.5" />
              {count}
              <span className="sr-only">{count === 1 ? " note" : " notes"}</span>
            </span>
          ) : null}
        </TreeItemLabel>
        {node.children ? (
          <TreeGroup className="grid gap-px">
            <FileRows nodes={node.children} viewed={viewed} notes={notes} />
          </TreeGroup>
        ) : null}
      </TreeItem>
    );
  });
}

// ---------- Review panel ----------

type Review = {
  scope: string[];
  onScopeChange: (scope: string[]) => void;
  files: ChangedFile[];
  tree: Node;
  open: string | null;
  onOpen: (path: string) => void;
  viewed: string[];
  notes: Record<string, DiffNote[]>;
  onDiscard: () => void;
};

function ReviewPanel({
  scope,
  onScopeChange,
  files,
  tree,
  open,
  onOpen,
  viewed,
  notes,
  onDiscard,
}: Review) {
  const folders = folderValues(tree);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const noteCount = Object.values(notes).reduce((n, list) => n + list.length, 0);
  const seen = files.filter((f) => viewed.includes(f.path)).length;
  return (
    <section
      aria-label="Code review"
      className="flex w-[320px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-12 shrink-0 items-center gap-1 pr-1.5 pl-inset">
        <Button
          variant="ghost"
          render={<ScreenLink to="/chat" />}
          className="min-w-0 border-0 px-2.5"
        >
          Agent sessions
        </Button>
        <h2 className="text-sm font-medium whitespace-nowrap">Review in progress</h2>
        <Toolbar aria-label="Review actions" className="ml-auto">
          <Tooltip content="More">
            <ToolbarButton aria-label="More">
              <MoreIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </header>
      <div className="flex items-center gap-2 pr-1.5 pb-2 pl-pad">
        <ScopeMenu
          scope={scope}
          onScopeChange={onScopeChange}
          className={cn(
            "inline-flex h-control min-w-0 items-center gap-2 rounded-md border border-border bg-surface pr-1.5 pl-2.5 text-sm hover:bg-hover",
            focusRing,
          )}
        >
          <span className="truncate">{scopeLabel(scope)}</span>
          <span aria-hidden="true" className="h-4 w-px bg-separator" />
          <ChevronDownIcon className="shrink-0 text-muted" />
        </ScopeMenu>
        <Toolbar aria-label="File tree" className="ml-auto">
          <Tooltip content="Expand all">
            <ToolbarButton aria-label="Expand all" onClick={() => setCollapsed([])}>
              <ExpandAllIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Collapse all">
            <ToolbarButton
              aria-label="Collapse all"
              onClick={() => setCollapsed(folders.filter((f) => f !== ROOT))}
            >
              <CollapseAllIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-[calc(var(--spacing-pad)-4px)]">
        <Tree
          aria-label="Files to review"
          value={open}
          onValueChange={(value, details) => {
            // Only files open; pressing a folder opens or closes it.
            if (typeof value === "string" && !value.endsWith("/")) onOpen(value);
            else details.cancel();
          }}
          expanded={folders.filter((f) => !collapsed.includes(f))}
          onExpandedChange={(expanded) =>
            setCollapsed(folders.filter((f) => !expanded.includes(f)))
          }
          className="group/tree grid gap-px text-sm outline-none"
        >
          <TreeItem
            value={ROOT}
            label={PROJECT}
            className="outline-none focus-visible:*:data-[slot=tree-label]:outline-1 focus-visible:*:data-[slot=tree-label]:-outline-offset-1 focus-visible:*:data-[slot=tree-label]:outline-focus"
          >
            <TreeItemLabel className="flex h-row cursor-default items-center gap-1.5 rounded-sm pr-2 pl-1 select-none hover:bg-hover [&_svg]:shrink-0">
              <FolderIcon className="text-muted" />
              <span>{PROJECT}</span>
              <span className="truncate text-muted">
                {plural(files.length, "file")} · {seen} viewed
              </span>
            </TreeItemLabel>
            <TreeGroup className="grid gap-px">
              <FileRows nodes={tree.children ?? []} viewed={viewed} notes={notes} />
            </TreeGroup>
          </TreeItem>
        </Tree>
      </div>
      <footer className="flex items-center gap-2 p-pad">
        {noteCount ? (
          <Button variant="primary" render={<ScreenLink to="/chat" />}>
            Finish & attach comments
          </Button>
        ) : (
          <Button variant="primary" disabled>
            Finish & attach comments
          </Button>
        )}
        <AlertDialog
          onOpenChange={(isOpen, details) => {
            if (!isOpen && details.returnValue === "confirm") onDiscard();
          }}
        >
          <AlertDialogTrigger render={<Button />}>Cancel</AlertDialogTrigger>
          <AlertDialogContent
            title="Discard the code review?"
            description={
              noteCount
                ? `Delete the ${noteCount === 1 ? "note" : `${noteCount} notes`} of this review and end the review?`
                : "End the review? It has no notes yet."
            }
            cancelLabel="No"
            confirmLabel="Discard"
          />
        </AlertDialog>
      </footer>
    </section>
  );
}

// ---------- Editor: tabs, diff toolbar, diff ----------

function NoteContext({ line }: { line: number }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs">
      <SparkleIcon className="shrink-0 text-muted" />
      <span className="truncate">{SESSION}</span>
      <Badge tone="info">In code review</Badge>
      <span className="shrink-0 text-muted">· Line {line}</span>
    </span>
  );
}

function EditorPanel({
  scope,
  onScopeChange,
  files,
  open,
  onOpen,
  onClose,
  notes,
  onNotesChange,
}: {
  scope: string[];
  onScopeChange: (scope: string[]) => void;
  files: ChangedFile[];
  open: string | null;
  onOpen: (path: string) => void;
  onClose: () => void;
  notes: DiffNote[];
  onNotesChange: (notes: DiffNote[]) => void;
}) {
  const [mode, setMode] = useState<"unified" | "split">("split");
  const [collapseUnchanged, setCollapseUnchanged] = useState(true);
  const [aligned, setAligned] = useState(false);
  const diffRef = useRef<HTMLDivElement>(null);
  const nav = useDiffNavigation(diffRef);
  const name = open ? open.slice(open.lastIndexOf("/") + 1) : null;
  const hunks: DiffHunk[] = open ? (diffs[open] ?? []) : [];
  const index = open ? files.findIndex((f) => f.path === open) : -1;
  const step = (by: number) => {
    const next = files[index + by];
    if (next) onOpen(next.path);
  };
  return (
    <section
      aria-label="Editor"
      className="flex min-w-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-12 shrink-0 items-center gap-1 border-b border-separator px-inset">
        <ScreenLink
          to="/chat"
          className={cn(
            "flex h-control items-center gap-1.5 rounded-md px-2.5 text-sm hover:bg-hover",
            focusRing,
          )}
        >
          <SparkleIcon className="shrink-0 text-muted" />
          {SESSION}
        </ScreenLink>
        {name ? (
          <span
            aria-current="page"
            className="flex h-control items-center gap-1.5 rounded-md border border-focus bg-selection pr-1 pl-2.5 text-sm"
          >
            <DiffIcon className="shrink-0" />
            Code review: {name}
            <Tooltip content="Close tab">
              <button
                type="button"
                aria-label={`Close code review: ${name}`}
                onClick={onClose}
                className={cn(
                  "grid size-6 place-items-center rounded-sm text-muted hover:bg-hover hover:text-fg",
                  focusRing,
                )}
              >
                <CloseIcon className="size-3.5" />
              </button>
            </Tooltip>
          </span>
        ) : null}
      </header>
      {open ? (
        <>
          <DiffToolbar
            differences={countDifferences(hunks)}
            onPrev={nav.prev}
            onNext={nav.next}
            mode={mode}
            onModeChange={setMode}
            collapseUnchanged={collapseUnchanged}
            onCollapseUnchangedChange={setCollapseUnchanged}
            aligned={aligned}
            onAlignedChange={setAligned}
            files={{
              index: index + 1,
              total: files.length,
              onPrev: () => step(-1),
              onNext: () => step(1),
            }}
            className="mx-inset mt-1.5 shrink-0"
          >
            <Button
              variant="ghost"
              render={<ScreenLink to="/chat" />}
              className="min-w-0 gap-1.5 px-2"
            >
              <SparkleIcon />
              Go to session
            </Button>
            <ScopeMenu
              scope={scope}
              onScopeChange={onScopeChange}
              className={cn(
                "inline-flex h-control items-center gap-1 rounded-md px-2 text-sm hover:bg-hover",
                focusRing,
              )}
            >
              {scopeLabel(scope)}
              <ChevronDownIcon className="text-muted" />
            </ScopeMenu>
          </DiffToolbar>
          <div ref={diffRef} className="min-h-0 flex-1 px-inset py-1.5">
            <DiffView
              key={open}
              path={open}
              hunks={hunks}
              mode={mode}
              language={diffLanguage(open)}
              collapseUnchanged={collapseUnchanged}
              aligned={aligned}
              labels={
                mode === "split"
                  ? {
                      before: (
                        <span className="flex min-w-0 items-center gap-1.5">
                          <LockIcon className="shrink-0 text-muted" />
                          main
                          <span className="truncate text-muted">{open}</span>
                        </span>
                      ),
                      after: `${BRANCH} (Local)`,
                    }
                  : { before: "Before", after: "Current" }
              }
              notes={notes}
              onNotesChange={onNotesChange}
              noteContext={(line) => <NoteContext line={line} />}
              noteMeta={(line) => `${PROJECT} · ${SESSION} · Line ${line} · Now`}
              className="h-full"
            />
          </div>
        </>
      ) : (
        <p className="grid flex-1 place-items-center text-sm text-muted">
          Open a file from the review to see its changes.
        </p>
      )}
    </section>
  );
}

// ---------- Screen ----------

const DISCOUNT = "src/main/kotlin/shop/cart/Discount.kt";

/** The line of Discount.kt that picks the rounding mode, for the saved note. */
function roundingLine() {
  for (const hunk of diffs[DISCOUNT] ?? [])
    for (const line of hunk.lines)
      if (line.kind === "add" && line.new && line.text.includes("RoundingMode.HALF_UP"))
        return line.new;
  return 1;
}

function seedNotes(): Record<string, DiffNote[]> {
  const line = roundingLine();
  return {
    [DISCOUNT]: [
      {
        id: "half-even",
        line: `new:${line}`,
        body: "Use RoundingMode.HALF_EVEN here, finance rounds to even.",
        meta: `${PROJECT} · ${SESSION} · Line ${line} · 12m ago`,
      },
    ],
  };
}

function CodeReviewPage() {
  const [scope, setScope] = useState<string[]>([LOCAL, "a41c9e2", "7d03b5f"]);
  const [open, setOpen] = useState<string | null>(DISCOUNT);
  const [viewed, setViewed] = useState<string[]>([DISCOUNT, "build.gradle.kts"]);
  const [notes, setNotes] = useState(seedNotes);
  const [panel, setPanel] = useState(true);

  const files = changedFiles.filter((f) => sourcesOf(f.path).some((id) => scope.includes(id)));
  const tree = fileTree(files);
  const ordered = fileOrder(tree);

  // Opening a file marks it viewed, as in Air.
  const openFile = (path: string) => {
    setOpen(path);
    setViewed((v) => (v.includes(path) ? v : [...v, path]));
  };
  const changeScope = (next: string[]) => {
    setScope(next);
    if (open && !sourcesOf(open).some((id) => next.includes(id))) setOpen(null);
  };
  const changeNotes = (path: string, list: DiffNote[]) =>
    setNotes((all) => ({ ...all, [path]: list }));

  return (
    <ScreenPage title="Code review screen" testId="code-review-screen">
      <AirRail active="tasks" />
      {panel ? (
        <ReviewPanel
          scope={scope}
          onScopeChange={changeScope}
          files={ordered}
          tree={tree}
          open={open}
          onOpen={openFile}
          viewed={viewed}
          notes={notes}
          onDiscard={() => {
            setNotes({});
            setViewed([]);
          }}
        />
      ) : null}
      <EditorPanel
        scope={scope}
        onScopeChange={changeScope}
        files={ordered}
        open={open}
        onOpen={openFile}
        onClose={() => setOpen(null)}
        notes={open ? (notes[open] ?? []) : []}
        onNotesChange={(list) => {
          if (open) changeNotes(open, list);
        }}
      />
      <SideToolbar panel={{ label: "Review", shown: panel, onShownChange: setPanel }} />
    </ScreenPage>
  );
}
