import { describe, expect, test } from "vitest";
// @ts-expect-error plain ESM script without types
import { buildCss, LAYERS, palette, readTheme, SEMANTIC } from "./gen-tokens.mjs";

const dark = readTheme("design/themes/expUI_dark.json");
const light = readTheme("design/themes/expUI_light.json");

/** The palette colour a semantic token or layer takes in theme `i`: 0 dark, 1 light. */
function hex(theme: unknown, i: number, name: string): string {
  const step = LAYERS[name]?.[i].match(/--([a-z]+-\d+)/)[1] ?? SEMANTIC[name][i];
  return Object.fromEntries(palette(theme))[`--${step}`];
}

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string) {
  const luminance = (color: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5]
      .map((at) => Number.parseInt(color.slice(at, at + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("tokens", () => {
  test("palette keeps Int UI values", () => {
    const vars = Object.fromEntries(palette(dark));
    expect(vars["--gray-1"]).toBe("#1e1f22");
    expect(vars["--blue-6"]).toBe("#3574f0");
  });

  test("every semantic token points at a step that exists in both themes", () => {
    for (const [i, theme] of [dark, light].entries()) {
      const names = new Set(palette(theme).map(([k]: [string]) => k));
      for (const refs of Object.values(SEMANTIC) as string[][]) {
        expect([...names]).toContain(`--${refs[i]}`);
      }
    }
  });

  test("layers name only steps that exist in both themes", () => {
    for (const [i, theme] of [dark, light].entries()) {
      const names = new Set(palette(theme).map(([k]: [string]) => k));
      for (const values of Object.values(LAYERS) as string[][]) {
        for (const [, step] of values[i]!.matchAll(/var\((--[a-z]+-\d+)\)/g)) {
          expect([...names]).toContain(step);
        }
      }
    }
  });

  // Text on the surfaces it sits on, and white on filled buttons: 4.5:1 in both themes.
  const readable: [text: string, surfaces: string[]][] = [
    ["text-muted", ["bg", "panel", "card", "selection", "selection-inactive"]],
    ["text-placeholder", ["bg", "panel", "card"]],
    ["link", ["bg", "panel", "card", "selection", "selection-inactive"]],
    ["error", ["bg", "panel"]],
    ["success", ["bg", "panel", "card"]],
    ["warning", ["panel", "card"]],
    ["diff-added", ["bg", "panel", "card", "selection", "selection-inactive"]],
    ["diff-removed", ["bg", "panel", "card", "selection", "selection-inactive"]],
    ["text-on-accent", ["accent", "accent-hover", "danger", "danger-hover"]],
  ];
  test.each(readable)("%s reads on every surface it sits on", (text, surfaces) => {
    for (const [i, theme] of [dark, light].entries()) {
      for (const surface of surfaces) {
        const ratio = contrast(hex(theme, i, text), hex(theme, i, surface));
        expect(ratio, `${text} on ${surface}, ${i ? "light" : "dark"}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test("a placeholder is never stronger than muted text", () => {
    for (const [i, theme] of [dark, light].entries()) {
      const [muted, placeholder, panel] = ["text-muted", "text-placeholder", "panel"].map((name) =>
        hex(theme, i, name),
      ) as [string, string, string];
      expect(contrast(placeholder, panel)).toBeLessThanOrEqual(contrast(muted, panel));
    }
  });

  test("light unsets the palette steps only dark has", () => {
    const [, css] = buildCss(dark, light).split('[data-theme="light"]');
    expect(css).toContain("--green-12: initial;");
    expect(css).toContain("--green-11: #f2fcf3;");
  });

  test("css has a dark default and a light override", () => {
    const css = buildCss(dark, light);
    expect(css).toContain(':root,\n[data-theme="dark"]');
    expect(css).toContain('[data-theme="light"]');
  });
});
