import { cn } from "./cn";
import { displayBox, displayText } from "./display-text.gen";

// A title in the Air display face, drawn as dots so the site ships no font. The dots
// come from scripts/gen-display-text.py, which knows only the titles it found in the
// source; any other text falls back to the font-display utility (Modul where the local
// stylesheet has it, Inter elsewhere). Each word is its own SVG with a break between, so a long title wraps.

const { upm, top, bottom, radius: r, space, grid } = displayBox;
const height = (top - bottom) / upm;

/** A dot is two half-circle arcs from its left edge. */
function wordPath(coords: number[]) {
  let d = "";
  for (let i = 0; i < coords.length; i += 2) {
    const x = (coords[i] as number) * grid;
    const y = (coords[i + 1] as number) * grid;
    d += `M${x - r} ${-y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
  return d;
}

/** A page or screen title in JetBrains Modul. Pass the title as a plain string. */
export function DisplayText({ children, className }: { children: string; className?: string }) {
  const words = displayText[children];
  if (!words) return <span className={cn("font-display", className)}>{children}</span>;
  return (
    <span data-slot="display-text" className={className}>
      <span className="sr-only">{children}</span>
      {words.map(([advance, coords], i) => (
        <span key={i} aria-hidden="true">
          {i > 0 ? <wbr /> : null}
          <svg
            viewBox={`0 ${-top} ${advance} ${top - bottom}`}
            fill="currentColor"
            overflow="visible"
            className="inline-block"
            style={{
              width: `${advance / upm}em`,
              height: `${height}em`,
              verticalAlign: `${bottom / upm}em`,
              // The word space of Modul; at the end of a line it falls past the edge.
              marginRight: i < words.length - 1 ? `${space / upm}em` : undefined,
            }}
          >
            <path d={wordPath(coords)} />
          </svg>
        </span>
      ))}
    </span>
  );
}
