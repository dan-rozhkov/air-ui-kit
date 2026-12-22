import { Listbox, ListboxItem } from "@ui-sdk/react/listbox";
import {
  MenuCheckboxItem,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
} from "@ui-sdk/react/menu";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "./button";
import { cn, focusRing } from "./cn";
import { type CodeLanguage, kindClass, tokenize } from "./code-block";
import {
  buildSegments,
  foldLineKey,
  type DiffHunk,
  type DiffLine,
  type Range,
  type Segment,
  wordDiff,
} from "./diff-model";
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckIcon,
  CollapseAllIcon,
  CommentIcon,
  ExpandAllIcon,
  FileIcon,
  MoreIcon,
  NoteIcon,
  PencilIcon,
  PlusIcon,
  SettingsIcon,
  SideBySideIcon,
  TrashIcon,
  UnifiedIcon,
} from "./icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu";
import { popupItem } from "./popup";
import { SegmentedControl } from "./segmented";
import { Toolbar, ToolbarButton, ToolbarToggle } from "./toolbar";
import { Tooltip } from "./tooltip";

export {
  countDifferences,
  type DiffHunk,
  type DiffLine,
  diffStats,
  fileDiff,
  parseUnifiedDiff,
} from "./diff-model";

/** A review note on one line: `line` is "old:12" (a removed line) or "new:25". */
export type DiffNote = { id: string; line: string; body: string; meta?: ReactNode };

/** The highlighting language for a file path, by its extension. */
export function diffLanguage(path: string): CodeLanguage {
  const ext = path.slice(path.lastIndexOf(".") + 1);
  if (ext === "kt" || ext === "kts") return "kotlin";
  if (["ts", "tsx", "js", "jsx", "mjs"].includes(ext)) return "ts";
  if (ext === "json") return "json";
  if (ext === "yml" || ext === "yaml") return "yaml";
  if (ext === "sh") return "bash";
  if (ext === "conf") return "hocon";
  return "text";
}

// ─── Lines ──────────────────────────────────────────────────────────────────

type Tone = "inserted" | "deleted" | "modified";

const toneBg: Record<Tone, string> = {
  inserted: "bg-diff-inserted",
  deleted: "bg-diff-deleted",
  modified: "bg-diff-modified",
};
// Changed words inside a changed line: the scheme's stronger "stripe" colour.
const toneWord: Record<Tone, string> = {
  inserted: "bg-diff-inserted-stripe",
  deleted: "bg-diff-deleted-stripe",
  modified: "bg-diff-modified-stripe",
};
const toneLine: Record<Tone, string> = {
  inserted: "before:bg-diff-inserted",
  deleted: "before:bg-diff-deleted",
  modified: "before:bg-diff-modified",
};
const toneFill: Record<Tone, string> = {
  inserted: "var(--diff-inserted)",
  deleted: "var(--diff-deleted)",
  modified: "var(--diff-modified)",
};

function Code({
  text,
  language,
  words,
  tone,
}: {
  text: string;
  language: CodeLanguage;
  words?: Range[];
  tone?: Tone;
}) {
  const parts: { text: string; className: string }[] = [];
  let at = 0;
  for (const t of tokenize(text, language)) {
    // Cut each syntax token where a changed word starts or ends.
    for (let s = 0; s < t.text.length;) {
      const pos = at + s;
      const hit = words?.find(([a, b]) => pos >= a && pos < b);
      const edge = hit ? hit[1] : Math.min(...(words ?? []).map(([a]) => a).filter((a) => a > pos));
      const end = Math.min(t.text.length, edge - at);
      parts.push({
        text: t.text.slice(s, end),
        className: cn(
          kindClass[t.kind],
          // The scheme's comment grey sinks into the tint of a changed line.
          tone && t.kind === "comment" && "text-editor-fg/75",
          hit && tone && toneWord[tone],
        ),
      });
      s = end;
    }
    at += t.text.length;
  }
  return (
    <>
      {parts.map((p, i) =>
        p.className ? (
          <span key={`${i}:${p.text}`} className={p.className}>
            {p.text}
          </span>
        ) : (
          p.text
        ),
      )}
      {text === "" ? "​" : null}
    </>
  );
}

type Cell = {
  line: DiffLine;
  /** Line numbers in the gutter: one per side, two in unified view. */
  nums: (number | undefined)[];
  /** The number a new note goes to, and its id ("old:12"). */
  num: number;
  noteId: string;
  /** Note ids shown under this line: an unchanged line in unified view answers to both. */
  aliases: string[];
  tone?: Tone;
  words?: Range[];
};

type Item =
  | { t: "line"; key: string; cell: Cell; slot?: string }
  | { t: "filler"; key: string; slot: string }
  | { t: "fold"; key: string; lines: string[] }
  | { t: "header"; key: string; text: string }
  | {
      t: "block";
      key: string;
      index: number;
      tone: Tone;
      /** The side that takes focus when you step to this change. */
      focus: boolean;
      items: Item[];
    };

const blockTone = (seg: { dels: DiffLine[]; adds: DiffLine[] }): Tone =>
  seg.dels.length && seg.adds.length ? "modified" : seg.dels.length ? "deleted" : "inserted";

/** Word ranges for the k-th removed and added line of a modified block. */
function pairWords(seg: { dels: DiffLine[]; adds: DiffLine[] }, k: number, on: boolean) {
  const del = seg.dels[k];
  const add = seg.adds[k];
  if (!on || !del || !add) return { old: undefined, new: undefined };
  return wordDiff(del.text, add.text);
}

function unifiedItems(segments: Segment[], words: boolean): Item[] {
  return segments.map((seg, i): Item => {
    if (seg.type === "header") return { t: "header", key: `h${i}`, text: seg.text };
    if (seg.type === "fold") return { t: "fold", key: seg.key, lines: seg.lines.map(foldLineKey) };
    if (seg.type === "line") {
      const l = seg.line;
      return {
        t: "line",
        key: `c${l.old}:${l.new}`,
        cell: {
          line: l,
          nums: [l.old, l.new],
          num: l.new ?? 0,
          noteId: `new:${l.new}`,
          aliases: [`new:${l.new}`, `old:${l.old}`],
        },
      };
    }
    const items: Item[] = [
      ...seg.dels.map((l, k): Item => ({
        t: "line",
        key: `d${l.old}`,
        cell: {
          line: l,
          nums: [l.old, undefined],
          num: l.old ?? 0,
          noteId: `old:${l.old}`,
          aliases: [`old:${l.old}`],
          tone: "deleted",
          words: pairWords(seg, k, words).old,
        },
      })),
      ...seg.adds.map((l, k): Item => ({
        t: "line",
        key: `a${l.new}`,
        cell: {
          line: l,
          nums: [undefined, l.new],
          num: l.new ?? 0,
          noteId: `new:${l.new}`,
          aliases: [`new:${l.new}`],
          tone: "inserted",
          words: pairWords(seg, k, words).new,
        },
      })),
    ];
    return {
      t: "block",
      key: `b${seg.index}`,
      index: seg.index,
      tone: "modified",
      focus: true,
      items,
    };
  });
}

/**
 * Both sides of the side-by-side view. Unaligned (IntelliJ's default), each side
 * only has its own lines; aligned, the shorter side of a change gets empty
 * filler rows. `slots` lists, by row, the lines that share a row across sides.
 */
function splitItems(segments: Segment[], words: boolean, aligned: boolean) {
  const left: Item[] = [];
  const right: Item[] = [];
  const slots = new Map<string, Cell[]>();
  const cellOf = (l: DiffLine, side: "left" | "right", tone?: Tone, w?: Range[]): Cell => {
    const n = (side === "left" ? l.old : l.new) ?? 0;
    const id = `${side === "left" ? "old" : "new"}:${n}`;
    return { line: l, nums: [n], num: n, noteId: id, aliases: [id], tone, words: w };
  };
  segments.forEach((seg, i) => {
    if (seg.type === "header") {
      left.push({ t: "header", key: `h${i}`, text: seg.text });
      right.push({ t: "header", key: `h${i}`, text: seg.text });
    } else if (seg.type === "fold") {
      const fold = { t: "fold", key: seg.key, lines: seg.lines.map(foldLineKey) } as const;
      left.push(fold);
      right.push(fold);
    } else if (seg.type === "line") {
      const slot = `c${seg.line.old}`;
      const pair = [cellOf(seg.line, "left"), cellOf(seg.line, "right")] as const;
      slots.set(slot, [...pair]);
      left.push({ t: "line", key: slot, cell: pair[0], slot });
      right.push({ t: "line", key: slot, cell: pair[1], slot });
    } else {
      const tone = blockTone(seg);
      const rows = Math.max(seg.dels.length, seg.adds.length);
      const sides = [
        { out: left, lines: seg.dels, side: "left" as const },
        { out: right, lines: seg.adds, side: "right" as const },
      ];
      for (const { out, lines, side } of sides) {
        const items = lines.map((l, k): Item => {
          const w = pairWords(seg, k, words && tone === "modified");
          const cell = cellOf(l, side, tone, side === "left" ? w.old : w.new);
          const slot = `b${seg.index}:${k}`;
          slots.set(slot, [...(slots.get(slot) ?? []), cell]);
          return { t: "line", key: slot, cell, slot };
        });
        out.push({
          t: "block",
          key: `b${seg.index}`,
          index: seg.index,
          tone,
          // The new side takes focus, the old one only for a pure removal.
          focus: side === "right" ? seg.adds.length > 0 : seg.adds.length === 0,
          items,
        });
        if (aligned)
          for (let k = lines.length; k < rows; k++)
            out.push({ t: "filler", key: `f${seg.index}:${k}`, slot: `b${seg.index}:${k}` });
      }
    }
  });
  return { left, right, slots };
}

// ─── Notes ──────────────────────────────────────────────────────────────────

const noteCard = "rounded-lg border border-separator bg-card font-sans text-sm text-fg";

function NoteCard({
  note,
  onEdit,
  onDelete,
}: {
  note: DiffNote;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article aria-label="Note" className={cn(noteCard, "p-3")}>
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 whitespace-pre-wrap">{note.body}</p>
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                icon
                aria-label="More actions"
                className="-mt-1.5 -mr-1.5 text-muted hover:text-fg"
              />
            }
          >
            <MoreIcon />
          </MenuTrigger>
          <MenuContent align="end" className="min-w-36">
            <MenuItem value="edit" icon={<PencilIcon />} onSelect={onEdit}>
              Edit
            </MenuItem>
            <MenuItem value="delete" icon={<TrashIcon />} onSelect={onDelete}>
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      {note.meta ? (
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5 text-muted">
          {note.meta}
        </div>
      ) : null}
    </article>
  );
}

function NoteDraft({
  value,
  onChange,
  onSubmit,
  onCancel,
  context,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  context?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Opens with the caret at the end, ready to type.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  return (
    <form
      aria-label="New note"
      className={cn(noteCard, "p-2")}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div
        className={cn(
          "flex items-end gap-2 rounded-md border border-border bg-surface py-1.5 pr-1.5 pl-2",
          "focus-within:border-focus focus-within:outline-solid focus-within:outline-1 focus-within:outline-focus",
        )}
      >
        <textarea
          ref={ref}
          aria-label="Note"
          rows={2}
          value={value}
          placeholder="Leave a note for the agent"
          onChange={(e) => onChange(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSubmit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onCancel();
            }
          }}
          className="max-h-40 min-h-10 flex-1 resize-none self-stretch bg-transparent py-0.5 text-sm text-fg outline-none [field-sizing:content] placeholder:text-placeholder"
        />
        <Button
          type="submit"
          variant="primary"
          icon
          aria-label="Add note"
          disabled={!value.trim()}
          className="size-[calc(var(--ui-control)-6px)] rounded-sm"
        >
          <PlusIcon />
        </Button>
      </div>
      <div className="mt-1 flex min-w-0 items-center gap-1.5 pl-2 text-muted">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{context}</span>
        <Button type="button" variant="ghost" onClick={onCancel} className="-mr-1 min-w-0 px-2.5">
          Cancel
        </Button>
      </div>
    </form>
  );
}

// Removed and before-side lines say so: their numbers can repeat the new side's.
const noteLabel = (c: Cell) =>
  c.line.kind === "del"
    ? `Add note on removed line ${c.num}`
    : c.noteId.startsWith("old:")
      ? `Add note on old line ${c.num}`
      : `Add note on line ${c.num}`;

// ─── Viewer ─────────────────────────────────────────────────────────────────

type DiffViewProps = {
  /** The file path, used to name the view and its tables. */
  path: string;
  hunks: DiffHunk[];
  mode?: "unified" | "split";
  language?: CodeLanguage;
  /** Folds unchanged runs, keeping a few lines around each change. Default true. */
  collapseUnchanged?: boolean;
  /** Side by side only: pairs the rows of each change, so both sides line up. Default false. */
  aligned?: boolean;
  /** Changed words inside changed lines get a stronger tint. Default "words". */
  highlight?: "words" | "lines";
  /** Side by side: a header over each side. Unified: the Before / Current legend. */
  labels?: { before: ReactNode; after: ReactNode };
  notes?: DiffNote[];
  defaultNotes?: DiffNote[];
  onNotesChange?: (notes: DiffNote[]) => void;
  /** Rendered under a draft note, e.g. the session it goes to. Gets the line number. */
  noteContext?: (line: number) => ReactNode;
  /** The meta line of a note you add. Default "Line N · Now". */
  noteMeta?: (line: number) => ReactNode;
  className?: string;
};

/**
 * One side's sideways scroll. While a long line runs on past the edge, a shadow lies on
 * that edge; `edge` keeps it clear of a gutter that sticks to the right.
 */
function SideScroll({ edge, children }: { edge: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const check = () => {
    const el = ref.current;
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(check);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return (
    <div data-more={more ? "" : undefined} className="group/side relative min-w-0">
      <div ref={ref} onScroll={check} className="@container overflow-x-auto">
        {children}
      </div>
      <div
        aria-hidden="true"
        data-slot="diff-more"
        style={{ right: edge }}
        className="pointer-events-none absolute inset-y-0 z-[1] w-5 bg-linear-to-l from-black/40 to-transparent opacity-0 transition-opacity group-data-more/side:opacity-100 in-data-[theme=light]:from-black/12 motion-reduce:transition-none"
      />
    </div>
  );
}

type Shape = { d: string; mid: string; tone: Tone };

const DIVIDER = 28;
const NOTE_COL = 24;

let nextNoteId = 0;

// The IntelliJ diff viewer in editor colours. Side by side, each side keeps its
// own lines and the divider joins a change on the left to the same change on
// the right with a curved band; unified, the old and new lines sit in one
// column with two gutters. Hover a line number to leave a note on the line.
export function DiffView({
  path,
  hunks,
  mode = "unified",
  language = "text",
  collapseUnchanged = true,
  aligned = false,
  highlight = "words",
  labels,
  notes: notesProp,
  defaultNotes = [],
  onNotesChange,
  noteContext,
  noteMeta = (line) => `Line ${line} · Now`,
  className,
}: DiffViewProps) {
  const [innerNotes, setInnerNotes] = useState(defaultNotes);
  const notes = notesProp ?? innerNotes;
  const setNotes = (next: DiffNote[]) => {
    if (!notesProp) setInnerNotes(next);
    onNotesChange?.(next);
  };
  const [draft, setDraft] = useState<{ line: string; num: number; edit?: string; text: string }>();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const bodyRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const lastShapes = useRef("");

  const noted = new Set(notes.map((n) => n.line));
  if (draft) noted.add(draft.line);
  const segments = buildSegments(hunks, {
    collapse: collapseUnchanged,
    expanded,
    keep: (l) =>
      (l.old !== undefined && noted.has(`old:${l.old}`)) ||
      (l.new !== undefined && noted.has(`new:${l.new}`)),
  });
  const words = highlight === "words";
  const split = mode === "split" ? splitItems(segments, words, aligned) : null;
  const unified = split ? [] : unifiedItems(segments, words);

  let maxLine = 1;
  for (const h of hunks)
    for (const l of h.lines) maxLine = Math.max(maxLine, l.old ?? 0, l.new ?? 0);
  // JetBrains Mono is 0.6em wide: 7.5px at 12.5px, plus 8px each side.
  const numW = Math.ceil(String(maxLine).length * 7.5) + 16;

  const hasNotes = (c: Cell) =>
    notes.some((n) => c.aliases.includes(n.line)) || (!!draft && c.aliases.includes(draft.line));

  const focusLine = (id: string) =>
    bodyRef.current?.querySelector<HTMLElement>(`[data-note-for="${id}"]`)?.focus();

  const closeDraft = () => {
    if (draft) focusLine(draft.line);
    setDraft(undefined);
  };
  const submitDraft = () => {
    if (!draft || !draft.text.trim()) return;
    const body = draft.text.trim();
    if (draft.edit) setNotes(notes.map((n) => (n.id === draft.edit ? { ...n, body } : n)));
    else
      setNotes([
        ...notes,
        { id: `note-${++nextNoteId}`, line: draft.line, body, meta: noteMeta(draft.num) },
      ]);
    closeDraft();
  };

  // Lines up the note slots of aligned rows, then measures every change on both
  // sides from the DOM and draws the divider bands between them. Runs after each
  // render and whenever a side changes size (a note, a fold, a font).
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const divider = dividerRef.current;
    if (!body) return;
    // Heights set for aligned rows last time: they must not outlive alignment.
    const reset = () => {
      for (const el of body.querySelectorAll<HTMLElement>("[data-note-row]"))
        el.style.minHeight = "";
    };
    if (!divider) {
      reset();
      lastShapes.current = "";
      return;
    }
    const measure = () => {
      reset();
      const groups = new Map<string, HTMLElement[]>();
      for (const el of body.querySelectorAll<HTMLElement>("[data-sync]")) {
        const key = el.dataset.sync ?? "";
        groups.set(key, [...(groups.get(key) ?? []), el]);
      }
      for (const els of groups.values()) {
        const h = Math.max(
          ...els.map((el) => el.querySelector("[data-sync-content]")?.clientHeight ?? 0),
        );
        for (const el of els) el.style.minHeight = `${h}px`;
      }
      const top = divider.getBoundingClientRect().top;
      const blocks = new Map<
        string,
        { tone: Tone; left?: [number, number]; right?: [number, number] }
      >();
      for (const el of body.querySelectorAll<HTMLElement>("[data-block]")) {
        const r = el.getBoundingClientRect();
        const key = el.dataset.block ?? "";
        const b = blocks.get(key) ?? { tone: (el.dataset.tone ?? "modified") as Tone };
        b[el.dataset.side === "left" ? "left" : "right"] = [r.top - top, r.bottom - top];
        blocks.set(key, b);
      }
      const W = DIVIDER;
      const c1 = W * 0.3;
      const c2 = W * 0.7;
      const next: Shape[] = [];
      for (const { tone, left, right } of blocks.values()) {
        if (!left || !right) continue;
        const [l1, l2] = left.map(Math.round) as [number, number];
        const [r1, r2] = right.map(Math.round) as [number, number];
        next.push({
          tone,
          // DiffDrawUtil.makeCurvePath: a cubic along the tops, back along the bottoms.
          d: `M0 ${l1}C${c1} ${l1} ${c2} ${r1} ${W} ${r1}L${W} ${r2}C${c2} ${r2} ${c1} ${l2} 0 ${l2}Z`,
          // …and a 1px curve through the middle, so a band never vanishes.
          mid: `M0 ${(l1 + l2) / 2}C${c1} ${(l1 + l2) / 2} ${c2} ${(r1 + r2) / 2} ${W} ${(r1 + r2) / 2}`,
        });
      }
      const key = JSON.stringify(next);
      if (key !== lastShapes.current) {
        lastShapes.current = key;
        setShapes(next);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of body.querySelectorAll("[data-side-content]")) observer.observe(el);
    return () => observer.disconnect();
  });

  const openFold = (lines: string[]) => setExpanded(new Set([...expanded, ...lines]));

  type Side = "unified" | "left" | "right";
  const gutterW = (side: Side) => (side === "unified" ? 2 * numW : numW) + NOTE_COL;
  const codeIndent = (side: Side) => (side === "left" ? 8 : gutterW(side) + 8);

  // The notes under a line, as a row of their own. In aligned rows a note on one
  // side leaves a gap of the same height on the other: both rows carry data-sync.
  const renderNotes = (cell: Cell | undefined, side: Side, slot: string | undefined) => {
    const list = cell ? notes.filter((n) => cell.aliases.includes(n.line)) : [];
    const drafting = !!cell && !!draft && !draft.edit && cell.aliases.includes(draft.line);
    const synced = aligned && split && slot && split.slots.get(slot)?.some(hasNotes);
    if (!list.length && !drafting && !synced) return null;
    return (
      <tr
        key={`${slot ?? cell?.noteId}:notes`}
        data-note-row
        data-sync={synced ? slot : undefined}
        className={cn("block font-sans", cell?.tone && toneBg[cell.tone])}
      >
        <td
          className="sticky left-0 z-[2] block w-[100cqw] pr-3"
          style={{ paddingLeft: codeIndent(side) }}
        >
          <div
            data-sync-content
            className={cn(
              "grid max-w-lg grid-cols-[minmax(0,1fr)] gap-1.5",
              (list.length > 0 || drafting) && "py-1.5",
            )}
          >
            {list.map((n) =>
              draft?.edit === n.id ? (
                <NoteDraft
                  key={n.id}
                  value={draft.text}
                  onChange={(text) => setDraft({ ...draft, text })}
                  onSubmit={submitDraft}
                  onCancel={closeDraft}
                  context={noteContext?.(draft.num)}
                />
              ) : (
                <NoteCard
                  key={n.id}
                  note={n}
                  onEdit={() =>
                    cell && setDraft({ line: n.line, num: cell.num, edit: n.id, text: n.body })
                  }
                  onDelete={() => setNotes(notes.filter((x) => x.id !== n.id))}
                />
              ),
            )}
            {drafting && draft ? (
              <NoteDraft
                value={draft.text}
                onChange={(text) => setDraft({ ...draft, text })}
                onSubmit={submitDraft}
                onCancel={closeDraft}
                context={noteContext?.(draft.num)}
              />
            ) : null}
          </div>
        </td>
      </tr>
    );
  };

  const renderLine = (item: Extract<Item, { t: "line" }>, side: Side) => {
    const { cell } = item;
    const kind = cell.line.kind;
    const sr = kind === "add" ? "Added: " : kind === "del" ? "Removed: " : "";
    const nums = cell.nums.map((n, i) => (
      <span
        key={i}
        className={cn(
          "shrink-0 pr-2 pl-1 text-right tabular-nums select-none",
          cell.tone ? "text-editor-fg/75" : "text-editor-line-number",
        )}
        style={{ width: numW }}
      >
        {n ?? ""}
      </span>
    ));
    const noteButton = (
      // 24px to press in a 20px row: the button reaches 2px over the rows next to it.
      <span className="-my-0.5 flex h-6 shrink-0" style={{ width: NOTE_COL }}>
        <button
          type="button"
          aria-label={noteLabel(cell)}
          data-note-for={cell.noteId}
          data-noted={hasNotes(cell) ? "" : undefined}
          onClick={() => setDraft({ line: cell.noteId, num: cell.num, text: "" })}
          className={cn(
            "grid size-6 place-items-center rounded-sm text-muted opacity-0 hover:text-fg",
            "group-hover/row:opacity-100 focus-visible:opacity-100 data-noted:opacity-100",
            focusRing,
          )}
        >
          <NoteIcon className="size-3.5" />
        </button>
      </span>
    );
    // The gutter stays put when the code scrolls sideways: on the right edge of
    // the left side, as in IntelliJ, and on the left edge elsewhere.
    const gutter = (
      <td
        className={cn(
          // The row in use lies over its neighbours, so all of its note button takes the press.
          "sticky z-[1] flex shrink-0 bg-inherit group-hover/row:z-[2] focus-within:z-[2]",
          side === "left"
            ? "right-0 border-l border-separator"
            : "left-0 border-r border-separator",
        )}
      >
        {side === "left" ? (
          <>
            {noteButton}
            {nums}
          </>
        ) : (
          <>
            {nums}
            {noteButton}
          </>
        )}
      </td>
    );
    const code = (
      <td className="relative block min-w-0 flex-1 pr-4 pl-2 whitespace-pre">
        {sr ? <span className="sr-only">{sr}</span> : null}
        <Code text={cell.line.text} language={language} words={cell.words} tone={cell.tone} />
      </td>
    );
    return [
      <tr
        key={item.key}
        data-line={cell.noteId}
        className={cn("group/row flex min-h-5 bg-editor-bg", cell.tone && toneBg[cell.tone])}
      >
        {side === "left" ? (
          <>
            {code}
            {gutter}
          </>
        ) : (
          <>
            {gutter}
            {code}
          </>
        )}
      </tr>,
      renderNotes(cell, side, item.slot),
    ];
  };

  // Rows: everything but a change block, which is a <tbody> of its own.
  const renderRows = (item: Exclude<Item, { t: "block" }>, side: Side): ReactNode => {
    if (item.t === "line") return renderLine(item, side);
    if (item.t === "filler")
      return [
        <tr key={item.key} aria-hidden="true" className="block h-5" />,
        renderNotes(undefined, side, item.slot),
      ];
    if (item.t === "header")
      return (
        <tr key={item.key} className="flex h-row items-center bg-diff-separator">
          <td
            className="sticky left-0 block truncate text-editor-line-number"
            style={{ paddingLeft: codeIndent(side) }}
          >
            {item.text}
          </td>
        </tr>
      );
    // Side by side, the right fold row is the button; the left one mirrors it.
    const primary = side !== "left";
    return (
      <tr key={item.key} className="flex h-row bg-diff-separator font-sans">
        <td className="sticky left-0 flex w-[100cqw]">
          <button
            type="button"
            tabIndex={primary ? undefined : -1}
            aria-hidden={primary ? undefined : true}
            onClick={() => openFold(item.lines)}
            className={cn(
              "flex flex-1 items-center gap-1.5 text-xs text-muted hover:text-fg",
              focusRing,
              "focus-visible:-outline-offset-2",
            )}
            style={{ paddingLeft: codeIndent(side) - (side === "left" ? 0 : NOTE_COL) }}
          >
            <ExpandAllIcon className="size-3.5" />
            {item.lines.length} unchanged lines
          </button>
        </td>
      </tr>
    );
  };

  const renderBlock = (item: Extract<Item, { t: "block" }>, side: Side) => {
    const empty = item.items.length === 0;
    return (
      <tbody
        key={item.key}
        aria-hidden={empty ? true : undefined}
        data-block={side === "unified" ? undefined : item.index}
        data-side={side}
        data-tone={item.tone}
        data-change-index={item.index}
        data-diff-change={item.focus ? "" : undefined}
        aria-label={item.focus ? `Change ${item.index + 1}` : undefined}
        tabIndex={item.focus ? -1 : undefined}
        className={cn(
          "block outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-focus",
          // Nothing on this side: a thin line where the change would be.
          empty &&
            cn(
              "relative h-0 before:absolute before:inset-x-0 before:-top-px before:h-0.5",
              toneLine[item.tone],
            ),
        )}
      >
        {empty ? null : item.items.map((i) => (i.t === "block" ? null : renderRows(i, side)))}
      </tbody>
    );
  };

  const renderSide = (items: Item[], side: Side, label: string) => {
    // Runs of plain rows go in one <tbody>, each change in its own.
    const groups: (Item[] | Extract<Item, { t: "block" }>)[] = [];
    for (const item of items) {
      const last = groups.at(-1);
      if (item.t === "block") groups.push(item);
      else if (Array.isArray(last)) last.push(item);
      else groups.push([item]);
    }
    return (
      <SideScroll edge={side === "left" ? gutterW(side) : 0}>
        {/* The last row's note button reaches 2px below it: room for that, or the side scrolls down. */}
        <table aria-label={label} data-side-content className="block w-max min-w-full pb-0.5">
          {groups.map((g) =>
            Array.isArray(g) ? (
              <tbody key={`rows:${g[0]?.key}`} className="block">
                {g.map((i) => (i.t === "block" ? null : renderRows(i, side)))}
              </tbody>
            ) : (
              renderBlock(g, side)
            ),
          )}
        </table>
      </SideScroll>
    );
  };

  return (
    <section
      aria-label={`Changes in ${path}`}
      className={cn(
        "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-md border border-separator bg-editor-bg",
        className,
      )}
    >
      {labels && split ? (
        <div
          className="grid shrink-0 border-b border-separator text-sm"
          style={{ gridTemplateColumns: `minmax(0,1fr) ${DIVIDER}px minmax(0,1fr)` }}
        >
          <div
            className="flex h-row min-w-0 items-center gap-1.5 truncate pr-2"
            style={{ paddingLeft: codeIndent("left") }}
          >
            {labels.before}
          </div>
          <div />
          <div
            className="flex h-row min-w-0 items-center gap-1.5 truncate pr-2"
            style={{ paddingLeft: codeIndent("right") }}
          >
            {labels.after}
          </div>
        </div>
      ) : null}
      {labels && !split ? (
        <div className="grid shrink-0 gap-1 border-b border-separator px-2 py-1.5 text-sm">
          <div className="flex items-center gap-1.5">{labels.before}</div>
          <div className="flex items-center gap-1.5">{labels.after}</div>
        </div>
      ) : null}
      <div
        ref={bodyRef}
        className="min-h-0 flex-1 overflow-y-auto font-mono text-xs leading-5 text-editor-fg"
      >
        {split ? (
          <div
            className="grid items-start"
            style={{ gridTemplateColumns: `minmax(0,1fr) ${DIVIDER}px minmax(0,1fr)` }}
          >
            {renderSide(split.left, "left", `Before: ${path}`)}
            <div ref={dividerRef} aria-hidden="true" className="relative self-stretch">
              <svg
                className="absolute inset-0 size-full overflow-visible"
                width={DIVIDER}
                aria-hidden="true"
              >
                {shapes.map((s) => (
                  <g key={s.d} fill={toneFill[s.tone]} stroke={toneFill[s.tone]}>
                    <path d={s.d} strokeWidth={0} />
                    <path d={s.mid} fill="none" strokeWidth={1} />
                  </g>
                ))}
              </svg>
            </div>
            {renderSide(split.right, "right", `After: ${path}`)}
          </div>
        ) : (
          renderSide(unified, "unified", `Changes in ${path}`)
        )}
      </div>
    </section>
  );
}

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** Moves focus to the previous/next change block inside the element; also binds F7 / Shift+F7 on window. */
export function useDiffNavigation(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "F7" || e.altKey || e.metaKey || e.ctrlKey || editable(e.target)) return;
      e.preventDefault();
      stepChange(ref.current, e.shiftKey ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ref]);
  return { prev: () => stepChange(ref.current, -1), next: () => stepChange(ref.current, 1) };
}

// Works from wherever focus is: inside a change on either side (step from it),
// elsewhere in the view (the next change below it, or the last one above it, on
// the same side), or outside (the first or the last change).
function stepChange(root: HTMLElement | null, dir: 1 | -1) {
  if (!root) return;
  const targets = new Map<number, HTMLElement>();
  for (const el of root.querySelectorAll<HTMLElement>("[data-diff-change]"))
    targets.set(Number(el.dataset.changeIndex), el);
  const count = targets.size;
  if (!count) return;
  const blocks = [...root.querySelectorAll<HTMLElement>("[data-change-index]")];
  const active = document.activeElement;
  let at: number;
  const holder = active ? blocks.find((b) => b.contains(active)) : undefined;
  if (holder) at = (Number(holder.dataset.changeIndex) + dir + count) % count;
  else if (active instanceof HTMLElement && root.contains(active)) {
    const table = active.closest("table");
    const side = blocks.filter((b) => !table || b.closest("table") === table);
    const y = active.getBoundingClientRect().top;
    const found =
      dir > 0
        ? side.find((b) => b.getBoundingClientRect().top > y)
        : side.findLast((b) => b.getBoundingClientRect().bottom <= y + 1);
    at = found ? Number(found.dataset.changeIndex) : dir > 0 ? 0 : count - 1;
  } else at = dir > 0 ? 0 : count - 1;
  const next = targets.get(at);
  if (!next) return;
  next.focus({ preventScroll: true });
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  next.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
}

// ─── Toolbar ────────────────────────────────────────────────────────────────

type DiffToolbarProps = {
  /** IntelliJ's "N differences". */
  differences: number;
  onPrev: () => void;
  onNext: () => void;
  /** The pencil: open the file in the editor. Bound to F4. */
  onJumpToSource?: () => void;
  mode: "unified" | "split";
  onModeChange: (mode: "unified" | "split") => void;
  collapseUnchanged: boolean;
  onCollapseUnchangedChange: (value: boolean) => void;
  /** In the Settings menu: Align changes in side-by-side diff. */
  aligned?: boolean;
  onAlignedChange?: (value: boolean) => void;
  /** In the Settings menu: Highlight words / Highlight lines. */
  highlight?: "words" | "lines";
  onHighlightChange?: (value: "words" | "lines") => void;
  /** "← 2/5 files →", also on Alt+← / Alt+→. */
  files?: { index: number; total: number; onPrev: () => void; onNext: () => void };
  /** Screen actions between the pencil and the files, like Go to session or a scope select. */
  children?: ReactNode;
  className?: string;
};

const checkItem = popupItem;

// The toolbar sits on the card step, where the plain separator grey vanishes in
// dark: its lines take the edge for that step.
const Sep = () => (
  <hr aria-orientation="vertical" className="mx-1 h-4 w-px shrink-0 border-0 bg-popup-border" />
);

// The diff window's toolbar: previous and next change, jump to source, screen
// actions, files, collapse unchanged, the count, viewer and settings.
export function DiffToolbar({
  differences,
  onPrev,
  onNext,
  onJumpToSource,
  mode,
  onModeChange,
  collapseUnchanged,
  onCollapseUnchangedChange,
  aligned,
  onAlignedChange,
  highlight,
  onHighlightChange,
  files,
  children,
  className,
}: DiffToolbarProps) {
  // F4 and Alt+arrows, as in the IDE. F7 belongs to useDiffNavigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "F4" &&
        onJumpToSource &&
        !e.altKey &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !editable(e.target)
      ) {
        e.preventDefault();
        onJumpToSource();
      } else if (files && e.altKey && !editable(e.target)) {
        if (e.key === "ArrowLeft" && files.index > 1) {
          e.preventDefault();
          files.onPrev();
        } else if (e.key === "ArrowRight" && files.index < files.total) {
          e.preventDefault();
          files.onNext();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const settings = onAlignedChange || onHighlightChange;
  return (
    <Toolbar
      aria-label="Diff"
      className={cn(
        "flex min-h-10 flex-wrap items-center gap-0.5 rounded-lg border border-separator bg-card px-1.5 py-1",
        className,
      )}
    >
      <Tooltip content="Previous difference" shortcut="shift+F7">
        <ToolbarButton aria-label="Previous difference" onClick={onPrev} disabled={!differences}>
          <ArrowUpIcon strokeWidth={1} />
        </ToolbarButton>
      </Tooltip>
      <Tooltip content="Next difference" shortcut="F7">
        <ToolbarButton aria-label="Next difference" onClick={onNext} disabled={!differences}>
          <ArrowDownIcon strokeWidth={1} />
        </ToolbarButton>
      </Tooltip>
      {onJumpToSource ? (
        <>
          <Sep />
          <Tooltip content="Jump to source" shortcut="F4">
            <ToolbarButton aria-label="Jump to source" onClick={onJumpToSource}>
              <PencilIcon />
            </ToolbarButton>
          </Tooltip>
        </>
      ) : null}
      {children ? (
        <>
          <Sep />
          {children}
        </>
      ) : null}
      {files ? (
        <>
          <Sep />
          <Tooltip content="Compare previous file" shortcut="alt+ArrowLeft">
            <ToolbarButton
              aria-label="Compare previous file"
              onClick={files.onPrev}
              disabled={files.index <= 1}
            >
              <ArrowLeftIcon />
            </ToolbarButton>
          </Tooltip>
          <span className="px-1 text-sm whitespace-nowrap text-link tabular-nums">
            {files.index}/{files.total} files
          </span>
          <Tooltip content="Compare next file" shortcut="alt+ArrowRight">
            <ToolbarButton
              aria-label="Compare next file"
              onClick={files.onNext}
              disabled={files.index >= files.total}
            >
              <ArrowRightIcon />
            </ToolbarButton>
          </Tooltip>
        </>
      ) : null}
      <Sep />
      <Tooltip content="Collapse unchanged fragments">
        <ToolbarToggle
          aria-label="Collapse unchanged fragments"
          pressed={collapseUnchanged}
          onPressedChange={(v) => onCollapseUnchangedChange(v)}
        >
          <CollapseAllIcon />
        </ToolbarToggle>
      </Tooltip>
      <span className="ml-auto px-2 text-sm whitespace-nowrap">
        {differences === 0
          ? "No differences"
          : `${differences} difference${differences === 1 ? "" : "s"}`}
      </span>
      <SegmentedControl
        aria-label="Viewer"
        value={mode}
        onValueChange={(v) => onModeChange(v === "split" ? "split" : "unified")}
        options={[
          {
            value: "split",
            label: (
              <>
                <SideBySideIcon />
                <span className="sr-only">Side-by-side viewer</span>
              </>
            ),
          },
          {
            value: "unified",
            label: (
              <>
                <UnifiedIcon />
                <span className="sr-only">Unified viewer</span>
              </>
            ),
          },
        ]}
        className="mr-1 [&_[role=radio]]:px-3.5"
      />
      {settings ? (
        <Menu>
          <MenuTrigger render={<ToolbarButton aria-label="Settings" />}>
            <SettingsIcon />
          </MenuTrigger>
          <MenuContent align="end" className="min-w-64">
            {onAlignedChange ? (
              <MenuCheckboxItem
                value="aligned"
                checked={!!aligned}
                onCheckedChange={(v) => onAlignedChange(v)}
                className={checkItem}
              >
                <span className="flex w-4 justify-center">
                  <MenuItemIndicator>
                    <CheckIcon />
                  </MenuItemIndicator>
                </span>
                Align changes in side-by-side diff
              </MenuCheckboxItem>
            ) : null}
            {onAlignedChange && onHighlightChange ? <MenuSeparator /> : null}
            {onHighlightChange ? (
              <MenuRadioGroup
                value={highlight ?? "words"}
                onValueChange={(v) => onHighlightChange(v === "lines" ? "lines" : "words")}
              >
                {(["lines", "words"] as const).map((v) => (
                  <MenuRadioItem key={v} value={v} className={checkItem}>
                    <span className="flex w-4 justify-center">
                      <MenuItemIndicator>
                        <CheckIcon />
                      </MenuItemIndicator>
                    </span>
                    {v === "lines" ? "Highlight lines" : "Highlight words"}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            ) : null}
          </MenuContent>
        </Menu>
      ) : null}
    </Toolbar>
  );
}

// ─── Changes list ───────────────────────────────────────────────────────────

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
  added: "text-diff-added",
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
              "flex h-row cursor-default items-center gap-2 rounded-sm px-2.5 text-sm outline-none select-none hover:bg-hover",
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
