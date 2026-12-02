import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cn, themeColors } from "./cn";

describe("cn", () => {
  it("lets a later class override an earlier one of the same kind", () => {
    expect(cn("min-w-18 px-3.5 gap-1.5", "min-w-0 px-1.5 gap-1")).toBe("min-w-0 px-1.5 gap-1");
  });

  it("keeps a theme colour and a theme size side by side", () => {
    expect(cn("text-xs text-muted")).toBe("text-xs text-muted");
    expect(cn("text-muted", "text-fg")).toBe("text-fg");
    expect(cn("h-control", "h-row")).toBe("h-row");
    expect(cn("bg-surface border-border", "bg-hover")).toBe("border-border bg-hover");
  });

  it("knows every colour in index.css", () => {
    // happy-dom gives import.meta.url an http scheme, so read from the project root.
    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    const inCss = [...css.matchAll(/^\s+--color-([a-z0-9-]+):/gm)].map((m) => m[1]);
    expect(themeColors.toSorted()).toEqual(inCss.toSorted());
  });
});
