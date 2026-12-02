import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { ArrowDownIcon } from "./icons";

const fg: Record<number, string> = {
  30: "text-ansi-gray",
  31: "text-ansi-red",
  32: "text-ansi-green",
  33: "text-ansi-yellow",
  34: "text-ansi-blue",
  35: "text-ansi-magenta",
  36: "text-ansi-cyan",
  37: "text-console-fg",
  90: "text-ansi-gray",
  91: "text-ansi-red",
  92: "text-ansi-green",
  93: "text-ansi-yellow",
  94: "text-ansi-blue",
  95: "text-ansi-magenta",
  96: "text-ansi-cyan",
  97: "text-console-fg",
};

type Span = { text: string; color?: string; bold?: boolean; dim?: boolean };

// ESC [ codes m: the ANSI "select graphic rendition" sequence.
const sgr = new RegExp(`${String.fromCharCode(27)}\\[([\\d;]*)m`, "g");

/** Splits a line with ANSI colour codes (ESC[…m) into styled spans. */
export function parseAnsi(line: string): Span[] {
  const spans: Span[] = [];
  let style: Omit<Span, "text"> = {};
  let last = 0;
  for (const m of line.matchAll(sgr)) {
    if (m.index > last) spans.push({ text: line.slice(last, m.index), ...style });
    for (const code of (m[1] || "0").split(";").map(Number)) {
      if (code === 0) style = {};
      else if (code === 1) style = { ...style, bold: true };
      else if (code === 2) style = { ...style, dim: true };
      else if (code === 22) style = { ...style, bold: false, dim: false };
      else if (code === 39) style = { ...style, color: undefined };
      else if (fg[code]) style = { ...style, color: fg[code] };
    }
    last = m.index + m[0].length;
  }
  if (last < line.length) spans.push({ text: line.slice(last), ...style });
  return spans;
}

type TerminalProps = {
  "aria-label": string;
  /** Output lines; ANSI colour codes are rendered. */
  lines: string[];
  /** The shell prompt after the output, like "~/repo (main) $". */
  prompt?: ReactNode;
  /** Height of the scroll area; 16rem by default. */
  className?: string;
};

// Int UI Terminal tool window: console colours from the editor scheme,
// follows new output until you scroll up, a button brings you back down.
export function Terminal({ "aria-label": label, lines, prompt, className }: TerminalProps) {
  return (
    <ScrollArea
      stickToEnd
      className={cn(
        "relative h-64 overflow-hidden rounded-md border border-separator bg-console-bg",
        className,
      )}
    >
      <ScrollAreaViewport
        role="log"
        aria-label={label}
        tabIndex={0}
        className="size-full outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
      >
        <ScrollAreaContent className="px-3 py-2.5 font-mono text-[12.5px] leading-5 text-console-fg">
          {lines.map((line, i) => (
            <div key={`${i}:${line}`} className="min-h-5 whitespace-pre-wrap break-all">
              {parseAnsi(line).map((s, j) => (
                <span
                  key={`${j}:${s.text}`}
                  className={cn(s.color, s.bold && "font-semibold", s.dim && "opacity-60")}
                >
                  {s.text}
                </span>
              ))}
            </div>
          ))}
          {prompt ? (
            <div className="flex items-center gap-2">
              <span className="text-ansi-green">{prompt}</span>
              <span
                aria-hidden="true"
                className="h-4 w-2 animate-pulse bg-console-fg/70 motion-reduce:animate-none"
              />
            </div>
          ) : null}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar className="flex w-2.5 p-0.5 opacity-0 transition-opacity data-visible:opacity-100">
        <ScrollAreaThumb className="w-full rounded-full bg-muted/40 hover:bg-muted/60" />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollToEnd
        aria-label="Scroll to the latest output"
        className="absolute right-3 bottom-3 grid size-7 place-items-center rounded-full border border-popup-border bg-surface text-muted shadow-md transition-opacity not-data-visible:pointer-events-none not-data-visible:opacity-0 hover:text-fg"
      >
        <ArrowDownIcon />
      </ScrollAreaScrollToEnd>
    </ScrollArea>
  );
}
