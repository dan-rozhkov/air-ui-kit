// The data side of the diff viewer: parsing, line and word diffs, change blocks
// and folds. No React here, so the tests can reach every rule.

export type DiffLine = {
  kind: "context" | "add" | "del";
  old?: number;
  new?: number;
  text: string;
};
export type DiffHunk = {
  header: string;
  lines: DiffLine[];
  /** Set by fileDiff: the hunk is the whole file, so the viewer shows no header. */
  whole?: boolean;
};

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

const toLines = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));

/** Edit steps above which a diff gives up and calls the rest one change. */
const MAX_TRACE = 20_000_000;

/**
 * Longest common subsequence of two lists by Myers' O(ND) diff: for each item,
 * whether it is kept. Past MAX_TRACE the lists count as wholly different.
 */
function lcs<T>(a: T[], b: T[]): { keepA: boolean[]; keepB: boolean[] } {
  const n = a.length;
  const m = b.length;
  const keepA = Array<boolean>(n).fill(false);
  const keepB = Array<boolean>(m).fill(false);
  const max = n + m;
  if (max === 0) return { keepA, keepB };
  const off = max;
  const v = new Int32Array(2 * max + 2);
  // trace[d]: the furthest x on each diagonal before step d.
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= max && found < 0; d++) {
    if ((d + 1) * v.length > MAX_TRACE) return { keepA, keepB };
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && (v[off + k - 1] ?? 0) < (v[off + k + 1] ?? 0));
      let x = down ? (v[off + k + 1] ?? 0) : (v[off + k - 1] ?? 0) + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  let x = n;
  let y = m;
  for (let d = found; d >= 0; d--) {
    const prev = trace[d] ?? v;
    const k = x - y;
    let px = 0;
    let py = 0;
    if (d > 0) {
      const down = k === -d || (k !== d && (prev[off + k - 1] ?? 0) < (prev[off + k + 1] ?? 0));
      const pk = down ? k + 1 : k - 1;
      px = prev[off + pk] ?? 0;
      py = px - pk;
      // The snake after the edit: matching items.
      const sx = down ? px : px + 1;
      const sy = down ? py + 1 : py;
      while (x > sx && y > sy) {
        keepA[--x] = true;
        keepB[--y] = true;
      }
    } else
      while (x > 0 && y > 0) {
        keepA[--x] = true;
        keepB[--y] = true;
      }
    x = px;
    y = py;
  }
  return { keepA, keepB };
}

/** Full-file diff of two texts: one hunk holding every line (context included), via a line LCS. */
export function fileDiff(before: string, after: string): DiffHunk[] {
  const a = toLines(before);
  const b = toLines(after);
  // Common head and tail first, so the table only covers the changed middle.
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail++;
  const { keepA, keepB } = lcs(a.slice(head, a.length - tail), b.slice(head, b.length - tail));

  const lines: DiffLine[] = [];
  let oldN = 1;
  let newN = 1;
  const context = (text: string) => lines.push({ kind: "context", old: oldN++, new: newN++, text });
  for (let k = 0; k < head; k++) context(a[k] ?? "");
  let i = 0;
  let j = 0;
  while (i < keepA.length || j < keepB.length) {
    // Removed lines of a block come before the added ones, as in git.
    while (i < keepA.length && !keepA[i])
      lines.push({ kind: "del", old: oldN++, text: a[head + i++] ?? "" });
    while (j < keepB.length && !keepB[j])
      lines.push({ kind: "add", new: newN++, text: b[head + j++] ?? "" });
    if (i < keepA.length && j < keepB.length) {
      context(a[head + i] ?? "");
      i++;
      j++;
    }
  }
  for (let k = a.length - tail; k < a.length; k++) context(a[k] ?? "");

  const start = (count: number) => (count ? 1 : 0);
  return [
    {
      header: `@@ -${start(a.length)},${a.length} +${start(b.length)},${b.length} @@`,
      lines,
      whole: true,
    },
  ];
}

/** Number of change blocks (runs of del/add), IntelliJ's "N differences". */
export function countDifferences(hunks: DiffHunk[]): number {
  let count = 0;
  for (const h of hunks) {
    let inBlock = false;
    for (const l of h.lines) {
      if (l.kind === "context") inBlock = false;
      else if (!inBlock) {
        inBlock = true;
        count++;
      }
    }
  }
  return count;
}

/** A changed span of a line: [start, end) in characters. */
export type Range = [number, number];

const wordTokens = (text: string) => text.match(/\w+|\s+|[^\w\s]/g) ?? [];

/**
 * Word-level changes between an old and a new line: words, spaces and single
 * punctuation marks are diffed, and runs split only by spaces are merged.
 * Returns no ranges when the lines share no words: the line tint says it all.
 */
export function wordDiff(before: string, after: string): { old: Range[]; new: Range[] } {
  const a = wordTokens(before);
  const b = wordTokens(after);
  const { keepA, keepB } = lcs(a, b);
  const shared = a.some((t, i) => keepA[i] && /\S/.test(t));
  if (!shared) return { old: [], new: [] };
  return { old: ranges(a, keepA), new: ranges(b, keepB) };
}

function ranges(tokens: string[], keep: boolean[]): Range[] {
  const out: Range[] = [];
  let at = 0;
  // Whether only spaces stand between the last change and this token.
  let joinable = false;
  tokens.forEach((t, i) => {
    const end = at + t.length;
    const space = !/\S/.test(t);
    const last = out.at(-1);
    if (!keep[i] && !space) {
      if (last && joinable) last[1] = end;
      else out.push([at, end]);
      joinable = true;
    } else if (!space) joinable = false;
    at = end;
  });
  return out;
}

// ─── Viewer model ───────────────────────────────────────────────────────────

/** Unchanged lines kept around a change when folding, as IntelliJ's default. */
export const FOLD_CONTEXT = 4;
/** Shorter unchanged runs are shown in full: a fold row would save nothing. */
const MIN_FOLD = 3;

/** Identifies an unchanged line across renders: put it in `expanded` to unfold it. */
export const foldLineKey = (l: DiffLine) => `${l.old ?? 0}:${l.new ?? 0}`;

export type Segment =
  | { type: "header"; text: string }
  | { type: "line"; line: DiffLine }
  | { type: "fold"; key: string; lines: DiffLine[] }
  | { type: "change"; index: number; dels: DiffLine[]; adds: DiffLine[] };

/**
 * Turns hunks into what the viewer draws: hunk headers (only when the diff is
 * partial), unchanged lines, change blocks, and folds of unchanged lines away
 * from any change. Lines in `keep` (noted lines) never fold, nor do lines whose
 * foldLineKey is in `expanded`, so an opened fold stays open as notes come and go.
 */
export function buildSegments(
  hunks: DiffHunk[],
  {
    collapse,
    expanded,
    keep,
  }: { collapse: boolean; expanded: ReadonlySet<string>; keep: (line: DiffLine) => boolean },
): Segment[] {
  const out: Segment[] = [];
  const partial = !(hunks.length === 1 && hunks[0]?.whole);
  let index = 0;
  for (const hunk of hunks) {
    if (partial) out.push({ type: "header", text: hunk.header });
    const lines = hunk.lines;
    for (let i = 0; i < lines.length;) {
      const first = lines[i];
      if (!first) break;
      if (first.kind !== "context") {
        const dels: DiffLine[] = [];
        const adds: DiffLine[] = [];
        // A block is every del and add up to the next unchanged line.
        for (let l = lines[i]; l && l.kind !== "context"; l = lines[++i])
          (l.kind === "del" ? dels : adds).push(l);
        out.push({ type: "change", index: index++, dels, adds });
        continue;
      }
      const run: DiffLine[] = [];
      const before = i > 0;
      for (let l = lines[i]; l?.kind === "context"; l = lines[++i]) run.push(l);
      const after = i < lines.length;
      pushRun(out, run, {
        collapse,
        expanded,
        keep,
        nearStart: before ? FOLD_CONTEXT : 0,
        nearEnd: after ? FOLD_CONTEXT : 0,
      });
    }
  }
  return out;
}

function pushRun(
  out: Segment[],
  run: DiffLine[],
  opts: {
    collapse: boolean;
    expanded: ReadonlySet<string>;
    keep: (line: DiffLine) => boolean;
    nearStart: number;
    nearEnd: number;
  },
) {
  const shown = run.map(
    (l, k) =>
      !opts.collapse ||
      k < opts.nearStart ||
      k >= run.length - opts.nearEnd ||
      opts.keep(l) ||
      opts.expanded.has(foldLineKey(l)),
  );
  for (let k = 0; k < run.length;) {
    const line = run[k];
    if (!line) break;
    if (shown[k]) {
      out.push({ type: "line", line });
      k++;
      continue;
    }
    let end = k;
    while (end < run.length && !shown[end]) end++;
    const hidden = run.slice(k, end);
    const key = `fold:${line.old ?? 0}:${line.new ?? 0}`;
    if (hidden.length < MIN_FOLD) for (const l of hidden) out.push({ type: "line", line: l });
    else out.push({ type: "fold", key, lines: hidden });
    k = end;
  }
}
