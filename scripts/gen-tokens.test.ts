import { describe, expect, test } from "vitest";
// @ts-expect-error plain ESM script without types
import { buildCss, LAYERS, palette, readTheme, SEMANTIC } from "./gen-tokens.mjs";

const dark = readTheme("design/themes/expUI_dark.json");
const light = readTheme("design/themes/expUI_light.json");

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

  test("css has a dark default and a light override", () => {
    const css = buildCss(dark, light);
    expect(css).toContain(':root,\n[data-theme="dark"]');
    expect(css).toContain('[data-theme="light"]');
  });
});
