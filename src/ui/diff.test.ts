import { describe, expect, it } from "vitest";
import {
  buildSegments,
  countDifferences,
  type DiffLine,
  diffStats,
  fileDiff,
  foldLineKey,
  parseUnifiedDiff,
  wordDiff,
} from "./diff-model";

const text = (n: number, from = 1) =>
  Array.from({ length: n }, (_, i) => `line ${from + i}`).join("\n");

describe("fileDiff", () => {
  it("keeps every line, numbered on both sides", () => {
    const [hunk] = fileDiff("a\nb\nc\n", "a\nB\nc\nd\n");
    expect(hunk?.header).toBe("@@ -1,3 +1,4 @@");
    expect(hunk?.lines).toEqual([
      { kind: "context", old: 1, new: 1, text: "a" },
      { kind: "del", old: 2, text: "b" },
      { kind: "add", new: 2, text: "B" },
      { kind: "context", old: 3, new: 3, text: "c" },
      { kind: "add", new: 4, text: "d" },
    ]);
  });

  it("puts removed lines before added ones in a block", () => {
    const kinds = fileDiff("x\n1\n2\ny", "x\n3\n4\n5\ny")[0]?.lines.map((l) => l.kind);
    expect(kinds).toEqual(["context", "del", "del", "add", "add", "add", "context"]);
  });

  it("reads a new file as all added", () => {
    const [hunk] = fileDiff("", "one\ntwo\n");
    expect(hunk?.header).toBe("@@ -0,0 +1,2 @@");
    expect(diffStats(fileDiff("", "one\ntwo\n"))).toEqual({ added: 2, removed: 0 });
  });

  it("diffs large files without a quadratic table", () => {
    const big = Array.from({ length: 20000 }, (_, i) => `row ${i}`);
    const after = [...big];
    after[5000] = "changed";
    after.splice(15000, 0, "inserted");
    const hunks = fileDiff(big.join("\n"), after.join("\n"));
    expect(diffStats(hunks)).toEqual({ added: 2, removed: 1 });
    expect(countDifferences(hunks)).toBe(2);
  });

  it("finds the shortest edit between interleaved changes", () => {
    const lines = fileDiff("a\nb\nc\nd\ne\nf", "a\nx\nc\ne\nf\ng")[0]?.lines ?? [];
    expect(lines.map((l) => `${l.kind[0]}${l.text}`)).toEqual([
      "ca",
      "db",
      "ax",
      "cc",
      "dd",
      "ce",
      "cf",
      "ag",
    ]);
  });

  it("has no changes for equal texts", () => {
    expect(countDifferences(fileDiff("a\nb", "a\nb"))).toBe(0);
  });
});

describe("countDifferences", () => {
  it("counts runs of changes, not lines", () => {
    const hunks = fileDiff("a\nb\nc\nd\ne", "a\nB\nB2\nc\nd\nE");
    expect(countDifferences(hunks)).toBe(2);
  });

  it("counts across hunks of a parsed diff", () => {
    const hunks = parseUnifiedDiff("@@ -1,2 +1,2 @@\n-a\n+b\n c\n@@ -10,2 +10,3 @@\n x\n+y\n-z\n");
    expect(countDifferences(hunks)).toBe(2);
  });
});

describe("wordDiff", () => {
  it("marks only the changed words", () => {
    const before = "        val NONE = Discount(0)";
    const after = "        val NONE = Discount(percent = 0)";
    const { old, new: next } = wordDiff(before, after);
    expect(old).toEqual([]);
    expect(next.map(([a, b]) => after.slice(a, b))).toEqual(["percent ="]);
  });

  it("joins changes split only by spaces", () => {
    const before = `return price - cut`;
    const after = `return (price - cut).setScale(2)`;
    const { new: next } = wordDiff(before, after);
    expect(next.map(([a, b]) => after.slice(a, b))).toEqual(["(", ").setScale(2)"]);
  });

  it("leaves lines with nothing in common to the line tint", () => {
    expect(wordDiff("foo bar", "baz qux")).toEqual({ old: [], new: [] });
  });
});

describe("buildSegments", () => {
  const before = text(30);
  const after = text(30).replace("line 15", "line fifteen");
  const hunks = fileDiff(before, after);
  const none = new Set<string>();
  const keep = () => false;

  it("folds unchanged runs, keeping four lines around a change", () => {
    const segs = buildSegments(hunks, { collapse: true, expanded: none, keep });
    expect(segs.map((s) => s.type)).toEqual([
      "fold",
      ...Array(4).fill("line"),
      "change",
      ...Array(4).fill("line"),
      "fold",
    ]);
    const first = segs[0];
    expect(first?.type === "fold" && first.lines.length).toBe(10);
  });

  it("shows everything when not collapsing, or once a fold is expanded", () => {
    expect(buildSegments(hunks, { collapse: false, expanded: none, keep })).toHaveLength(30);
    const first = buildSegments(hunks, { collapse: true, expanded: none, keep })[0];
    const expanded = new Set(first?.type === "fold" ? first.lines.map(foldLineKey) : []);
    const segs = buildSegments(hunks, { collapse: true, expanded, keep });
    expect(segs.filter((s) => s.type === "fold")).toHaveLength(1);
  });

  it("never folds a noted line", () => {
    const noted = (l: DiffLine) => l.new === 3;
    const segs = buildSegments(hunks, { collapse: true, expanded: none, keep: noted });
    expect(segs.some((s) => s.type === "line" && s.line.new === 3)).toBe(true);
  });

  it("keeps an expanded fold open when a note lands inside it", () => {
    const first = buildSegments(hunks, { collapse: true, expanded: none, keep })[0];
    const expanded = new Set(first?.type === "fold" ? first.lines.map(foldLineKey) : []);
    const noted = (l: DiffLine) => l.new === 3;
    const segs = buildSegments(hunks, { collapse: true, expanded, keep: noted });
    expect(segs.filter((s) => s.type === "fold")).toHaveLength(1);
    expect(segs.slice(0, 14).every((s) => s.type === "line")).toBe(true);
  });

  it("shows the header of a parsed hunk that starts at line 1", () => {
    for (const diff of ["@@ -1,2 +1,2 @@\n-a\n+b\n c\n", "@@ -1 +1 @@\n-a\n+b\n"]) {
      const segs = buildSegments(parseUnifiedDiff(diff), { collapse: true, expanded: none, keep });
      expect(segs[0]?.type).toBe("header");
    }
  });

  it("adds hunk headers only to a partial diff", () => {
    const partial = parseUnifiedDiff("@@ -12,2 +12,2 @@\n-a\n+b\n c\n");
    expect(buildSegments(partial, { collapse: true, expanded: none, keep })[0]?.type).toBe(
      "header",
    );
    expect(buildSegments(hunks, { collapse: true, expanded: none, keep })[0]?.type).not.toBe(
      "header",
    );
  });
});
