import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { cn, focusRing } from "./cn";
import { type CodeLanguage, kindClass, tokenize } from "./code-block";
import { CommentIcon, FileIcon, PlusIcon } from "./icons";
import { Textarea } from "./textarea";

export type DiffLine = {
  kind: "context" | "add" | "del";
  old?: number;
  new?: number;
  text: string;
};
export type DiffHunk = { header: string; lines: DiffLine[] };
export type DiffComment = { line: string; author: string; body: string };

/** Reads unified diff text (the part from the first @@ on) into hunks. */
export function parseUnifiedDiff(text: string): DiffHunk[] {
  const hunks: DiffHunk[] = [];
  let oldN = 0;
  let newN = 0;
  for (const raw of text.replace(/\n$/, "").split("\n")) {
    const head = raw.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/);
    if (head) {
      oldN = Number(head[1]);
      newN = Number(head[2]);
      hunks.push({ header: raw, lines: [] });
      continue;
    }
    const hunk = hunks.at(-1);
    if (!hunk) continue;
    const mark = raw[0];
    const body = raw.slice(1);
    if (mark === "+") hunk.lines.push({ kind: "add", new: newN++, text: body });
    else if (mark === "-") hunk.lines.push({ kind: "del", old: oldN++, text: body });
    else hunk.lines.push({ kind: "context", old: oldN++, new: newN++, text: body });
  }
  return hunks;
}

/** +added and −removed counts of a diff. */
export function diffStats(hunks: DiffHunk[]) {
  let added = 0;
  let removed = 0;
  for (const h of hunks)
    for (const l of h.lines) {
      if (l.kind === "add") added++;
      else if (l.kind === "del") removed++;
    }
  return { added, removed };
}

function Code({ text, language }: { text: string; language: CodeLanguage }) {
  return (
    <>
      {tokenize(text, language).map((t, i) =>
        t.kind === "plain" ? (
          t.text
        ) : (
          <span key={`${i}:${t.text}`} className={kindClass[t.kind]}>
            {t.text}
          </span>
        ),
      )}
      {text === "" ? "​" : null}
    </>
  );
}

const lineId = (l: DiffLine) => (l.kind === "del" ? `old:${l.old}` : `new:${l.new}`);
const srKind = { add: "Added: ", del: "Removed: ", context: "" };

type Side = { line?: DiffLine; tone: "inserted" | "deleted" | "modified" | "none" | "context" };
type SplitRow = { left: Side; right: Side };

// Side by side, IntelliJ style: a removed line paired with an added one is a
// modification (blue on both sides); a lone add is green, a lone removal grey.
function toSplit(lines: DiffLine[]): SplitRow[] {
  const rows: SplitRow[] = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line) break;
    if (line.kind === "context") {
      rows.push({ left: { line, tone: "context" }, right: { line, tone: "context" } });
      i++;
      continue;
    }
    const dels: DiffLine[] = [];
    const adds: DiffLine[] = [];
    for (let l = lines[i]; l?.kind === "del"; l = lines[++i]) dels.push(l);
    for (let l = lines[i]; l?.kind === "add"; l = lines[++i]) adds.push(l);
    const paired = dels.length > 0 && adds.length > 0;
    for (let k = 0; k < Math.max(dels.length, adds.length); k++) {
      rows.push({
        left: { line: dels[k], tone: dels[k] ? (paired ? "modified" : "deleted") : "none" },
        right: { line: adds[k], tone: adds[k] ? (paired ? "modified" : "inserted") : "none" },
      });
    }
  }
  return rows;
}

const toneBg = {
  inserted: "bg-diff-inserted",
  deleted: "bg-diff-deleted",
  modified: "bg-diff-modified",
  none: "bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--diff-separator)_5px_6px)]",
  context: "",
};

type DiffViewProps = {
  /** The file path, used to name the table. */
  path: string;
  hunks: DiffHunk[];
  mode?: "unified" | "split";
  language?: CodeLanguage;
  defaultComments?: DiffComment[];
  /** The name new comments are signed with. */
  you?: string;
  className?: string;
};

// IntelliJ diff viewer with editor colours: line numbers, hunk headers you can
// jump to (data-hunk), and review comments under a line: hover a line number
// and press + to add one.
export function DiffView({
  path,
  hunks,
  mode = "unified",
  language = "text",
  defaultComments = [],
  you = "You",
  className,
}: DiffViewProps) {
  const [comments, setComments] = useState(defaultComments);
  const [draftFor, setDraftFor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const draftRef = useRef<HTMLTextAreaElement>(null);
  // Moves focus into a comment form when it opens.
  useEffect(() => {
    if (draftFor) draftRef.current?.focus();
  }, [draftFor]);
  const cols = mode === "unified" ? 4 : 6;

  const addButton = (l: DiffLine) => (
    <button
      type="button"
      aria-label={`Comment on line ${l.kind === "del" ? l.old : l.new}`}
      onClick={() => {
        setDraftFor(lineId(l));
        setDraft("");
      }}
      className={cn(
        "absolute top-0.5 -left-1 z-10 grid size-4 place-items-center rounded-sm bg-accent text-on-accent opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100",
        focusRing,
      )}
    >
      <PlusIcon className="size-3" />
    </button>
  );

  const thread = (id: string) => {
    const list = comments.filter((c) => c.line === id);
    if (!list.length && draftFor !== id) return null;
    return (
      <tr>
        <td colSpan={cols} className="border-y border-separator bg-panel px-3 py-2.5 font-sans">
          <div className="grid max-w-xl gap-2.5">
            {list.map((c, i) => (
              <div key={`${i}:${c.body}`} className="flex gap-2 text-sm">
                <span className="flex h-lh shrink-0 items-center text-xs">
                  <Avatar name={c.author} size="sm" />
                </span>
                <div className="grid gap-0.5">
                  <span className="text-xs font-semibold">{c.author}</span>
                  <p className="whitespace-pre-wrap">{c.body}</p>
                </div>
              </div>
            ))}
            {draftFor === id ? (
              <form
                className="grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draft.trim()) return;
                  setComments([...comments, { line: id, author: you, body: draft.trim() }]);
                  setDraftFor(null);
                }}
              >
                <Textarea
                  aria-label="Comment"
                  ref={draftRef}
                  value={draft}
                  onChange={(e) => setDraft(e.currentTarget.value)}
                  placeholder="Leave a comment for the agent"
                />
                <div className="flex gap-2">
                  <Button type="submit" variant="primary" disabled={!draft.trim()}>
                    Add Comment
                  </Button>
                  <Button type="button" onClick={() => setDraftFor(null)}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        </td>
      </tr>
    );
  };

  const num =
    "w-[1%] min-w-10 px-2 text-right align-top text-editor-line-number select-none tabular-nums in-data-changed:text-editor-line-number-current";
  const code = "w-1/2 pr-4 align-top whitespace-pre";

  return (
    <div
      className={cn(
        "min-w-0 overflow-x-auto rounded-md border border-separator bg-editor-bg",
        className,
      )}
    >
      <table
        aria-label={`Changes in ${path}`}
        className="w-full border-collapse font-mono text-[12.5px] leading-5 text-editor-fg"
      >
        {hunks.map((hunk) => (
          <tbody key={hunk.header}>
            <tr>
              <th
                colSpan={cols}
                data-hunk
                tabIndex={-1}
                scope="rowgroup"
                className="h-7 bg-diff-separator px-3 text-left font-normal text-muted outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
              >
                {hunk.header}
              </th>
            </tr>
            {mode === "unified"
              ? hunk.lines.map((l) => (
                  <Fragment key={lineId(l) + l.kind}>
                    <tr
                      data-changed={l.kind === "context" ? undefined : ""}
                      className={cn(
                        "group/row",
                        l.kind === "add" && toneBg.inserted,
                        l.kind === "del" && toneBg.deleted,
                      )}
                    >
                      <td className={cn(num, "relative")}>
                        {addButton(l)}
                        {l.old ?? ""}
                      </td>
                      <td className={num}>{l.new ?? ""}</td>
                      <td
                        aria-hidden="true"
                        className="w-4 text-center align-top text-muted select-none"
                      >
                        {l.kind === "add" ? "+" : l.kind === "del" ? "−" : ""}
                      </td>
                      <td className={cn(code, "w-full")}>
                        <span className="sr-only">{srKind[l.kind]}</span>
                        <Code text={l.text} language={language} />
                      </td>
                    </tr>
                    {thread(lineId(l))}
                  </Fragment>
                ))
              : toSplit(hunk.lines).map((row, i) => {
                  const ids = [row.left.line, row.right.line]
                    .filter(Boolean)
                    .map((l) => lineId(l as DiffLine));
                  return (
                    <Fragment key={`${i}:${ids.join()}`}>
                      <tr className="group/row">
                        {(["left", "right"] as const).map((side) => {
                          const s = row[side];
                          const n = side === "left" ? s.line?.old : s.line?.new;
                          return (
                            <Fragment key={side}>
                              <td
                                className={cn(
                                  num,
                                  "relative",
                                  toneBg[s.tone],
                                  s.tone !== "context" &&
                                    s.tone !== "none" &&
                                    "text-editor-line-number-current",
                                  side === "right" && "border-l border-separator",
                                )}
                              >
                                {s.line && (side === "right" || s.line.kind === "del")
                                  ? addButton(s.line)
                                  : null}
                                {n ?? ""}
                              </td>
                              <td
                                aria-hidden="true"
                                className={cn(
                                  "w-4 text-center align-top text-muted select-none",
                                  toneBg[s.tone],
                                )}
                              >
                                {s.tone === "context" || s.tone === "none"
                                  ? ""
                                  : side === "left"
                                    ? "−"
                                    : "+"}
                              </td>
                              <td className={cn(code, toneBg[s.tone])}>
                                {s.line ? (
                                  <>
                                    <span className="sr-only">
                                      {side === "left" && s.line.kind === "del"
                                        ? "Removed: "
                                        : side === "right" && s.line.kind === "add"
                                          ? "Added: "
                                          : ""}
                                    </span>
                                    <Code text={s.line.text} language={language} />
                                  </>
                                ) : null}
                              </td>
                            </Fragment>
                          );
                        })}
                      </tr>
                      {ids.map((id) => (
                        <Fragment key={id}>{thread(id)}</Fragment>
                      ))}
                    </Fragment>
                  );
                })}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export type ChangedFile = {
  path: string;
  status: "modified" | "added" | "deleted";
  added: number;
  removed: number;
  /** Open review comments on the file. */
  comments?: number;
};

const statusColor = {
  modified: "text-link",
  added: "text-success",
  deleted: "text-muted line-through",
};

type ChangesListProps = {
  "aria-label": string;
  files: ChangedFile[];
  value?: string;
  onValueChange?: (path: string) => void;
  /** Extra content per file, like a viewed checkbox. */
  end?: (file: ChangedFile) => ReactNode;
  className?: string;
};

// The Changes tool window: file name coloured by status (VCS colours), the
// folder in muted text, +/− counts.
export function ChangesList({ files, onValueChange, end, className, ...props }: ChangesListProps) {
  return (
    <Listbox
      onValueChange={(v) => {
        if (v != null) onValueChange?.(String(v));
      }}
      className={cn("group/changes grid gap-px outline-none", className)}
      {...props}
    >
      {files.map((f) => {
        const slash = f.path.lastIndexOf("/");
        const name = f.path.slice(slash + 1);
        const dir = slash > 0 ? f.path.slice(0, slash) : "";
        return (
          <ListboxItem
            key={f.path}
            value={f.path}
            label={f.path}
            className={cn(
              "flex h-row cursor-default items-center gap-2 rounded-sm px-2 text-sm outline-none select-none hover:bg-hover",
              "data-selected:bg-selection-inactive group-focus-within/changes:data-selected:bg-selection",
              "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
            )}
          >
            <FileIcon className="shrink-0 text-muted" />
            <span className="flex min-w-0 items-baseline gap-2">
              <span className={cn("shrink-0", statusColor[f.status])}>{name}</span>
              <span className="min-w-0 truncate text-xs text-muted">{dir}</span>
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
              {f.comments ? (
                <span
                  className="flex items-center gap-0.5 text-muted"
                  title={`${f.comments} comments`}
                >
                  <CommentIcon className="size-3.5" />
                  {f.comments}
                </span>
              ) : null}
              {f.added ? <span className="text-diff-added">+{f.added}</span> : null}
              {f.removed ? <span className="text-diff-removed">−{f.removed}</span> : null}
            </span>
            {end?.(f)}
          </ListboxItem>
        );
      })}
    </Listbox>
  );
}
