import { describe, expect, it } from "vitest";
import { changedFiles, diffs } from "@/catalog/changes";
import { type CodeLanguage, tokenize } from "./code-block";
import { diffLanguage } from "./diff";

/** The tokens of a line that get a colour, as "kind text". */
const coloured = (line: string, language: CodeLanguage) =>
  tokenize(line, language)
    .filter((t) => t.kind !== "plain")
    .map((t) => `${t.kind} ${t.text}`);

describe("tokenize", () => {
  it("colours throw as a keyword", () => {
    expect(coloured('    throw new SignInError("expired");', "ts")).toEqual([
      "keyword throw",
      "keyword new",
      "call SignInError",
      'string "expired"',
    ]);
    expect(coloured("throw e", "kotlin")).toEqual(["keyword throw"]);
  });

  it("reads the inner lines of a block comment as a comment", () => {
    expect(coloured(" * Created by the promo service", "kotlin")).toEqual([
      "comment  * Created by the promo service",
    ]);
    expect(coloured("/** Off for good. */", "ts")).toEqual(["comment /** Off for good. */"]);
    expect(coloured("a * b", "ts")).toEqual([]);
  });

  it("colours the keys of a .conf file", () => {
    expect(coloured("    port = ${?PORT}", "hocon")).toEqual(["field port", "constant ${?PORT}"]);
    expect(coloured("checkout {", "hocon")).toEqual(["field checkout"]);
  });

  it("colours every changed file of the sample review", () => {
    const bare = changedFiles.filter(({ path }) => {
      const lines = (diffs[path] ?? []).flatMap((h) => h.lines);
      return !lines.some((l) => coloured(l.text, diffLanguage(path)).length > 0);
    });
    expect(bare).toEqual([]);
  });
});

it("keeps the counts every screen shows for the sample change", () => {
  const sum = (key: "added" | "removed") => changedFiles.reduce((n, f) => n + f[key], 0);
  expect([sum("added"), sum("removed")]).toEqual([33, 11]);
});
