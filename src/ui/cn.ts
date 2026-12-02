import { extendTailwindMerge } from "tailwind-merge";

/** Every --color-* in src/index.css. cn.test.ts fails when this list drifts. */
export const themeColors = [
  "bg",
  "panel",
  "surface",
  "hover",
  "pressed",
  "border",
  "separator",
  "popup-border",
  "checkbox-border",
  "fg",
  "muted",
  "disabled",
  "on-accent",
  "accent",
  "accent-hover",
  "focus",
  "selection",
  "selection-inactive",
  "link",
  "tooltip",
  "tooltip-border",
  "tooltip-fg",
  "tooltip-muted",
  "error",
  "error-border",
  "warning",
  "success",
  "diff-added",
  "diff-removed",
  "editor-bg",
  "editor-fg",
  "editor-caret-row",
  "editor-line-number",
  "editor-line-number-current",
  "diff-separator",
  "diff-inserted",
  "diff-inserted-stripe",
  "diff-deleted",
  "diff-deleted-stripe",
  "diff-modified",
  "diff-modified-stripe",
  "console-bg",
  "console-fg",
  "console-error",
  "console-system",
  "table-stripe",
  "table-grid",
  "progress-track",
  "progress-fill",
  "progress-passed",
  "progress-failed",
  "code-block-bg",
  "code-block-border",
  "banner-info-bg",
  "banner-info-border",
  "banner-warning-bg",
  "banner-warning-border",
  "banner-error-bg",
  "banner-error-border",
  "banner-fg",
  "ansi-red",
  "ansi-green",
  "ansi-yellow",
  "ansi-blue",
  "ansi-magenta",
  "ansi-cyan",
  "ansi-gray",
  "syntax-keyword",
  "syntax-string",
  "syntax-number",
  "syntax-comment",
  "syntax-function",
  "syntax-call",
  "syntax-class",
  "syntax-constant",
  "syntax-field",
  "syntax-metadata",
  "syntax-escape",
];

// tailwind-merge has to know the theme's names: otherwise text-muted (a colour)
// and text-xs (a size) look alike, and h-control isn't seen as a height.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      color: themeColors,
      text: ["xs", "sm", "base", "lg", "xl"],
      radius: ["sm", "md", "lg", "xl"],
      spacing: ["control", "row", "pad", "pad-lg"],
    },
  },
});

/** Joins class names; a later class wins over an earlier one of the same kind (px-1.5 over px-3.5). */
export function cn(...parts: Array<string | false | null | undefined>) {
  return merge(parts.filter(Boolean).join(" "));
}

/** The Int UI focus ring: 2px accent outline just outside the border. */
export const focusRing =
  "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus";
