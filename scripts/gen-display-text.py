"""Titles in the Air display face (JetBrains Modul) as dots, so the site needs no font.

Modul has no public licence, so the font stays on this machine (see src/fonts.local.css)
and only the finished titles are published. At weight 250 every glyph is a set of round
dots of one size, so a title is stored as the centres of its dots, word by word.

Run it after you add or change a title: npm run display-text
Needs the font at design/portfolio-covers/fonts/JetBrainsModul.ttf and
`pip install fonttools uharfbuzz`.

Titles it finds:
- <DisplayText>literal</DisplayText>, with or without props
- title="…" on <Page> and <ReviewCard>
- the data fields in SOURCES below, which screens show as titles.
"""

import json
import re
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "design/portfolio-covers/fonts/JetBrainsModul.ttf"
OUT = ROOT / "src/ui/display-text.gen.ts"
WEIGHT = 250
# Dot centres sit on a 50-unit grid; they are stored in grid steps.
GRID = 50

# Data whose field a screen renders through DisplayText.
SOURCES = [
    ("src/catalog/routines.tsx", "name"),
    ("src/catalog/schedule.tsx", "title"),
]


def collect() -> list[str]:
    found: set[str] = set()
    for path in sorted((ROOT / "src").rglob("*.tsx")):
        text = path.read_text()
        found.update(m.strip() for m in re.findall(r"<DisplayText\b[^>]*>([^<{]+)</DisplayText>", text))
        found.update(re.findall(r"<Page\s+title=\"([^\"]+)\"", text))
        for start in (m.end() for m in re.finditer(r"<ReviewCard\b", text)):
            title = re.search(r"\btitle=\"([^\"]+)\"", text[start : start + 800])
            if title:
                found.add(title.group(1))
    for file, field in SOURCES:
        text = (ROOT / file).read_text()
        found.update(re.findall(rf"\b{field}:\s*\"([^\"]+)\"", text))
    return sorted(found)


def main() -> None:
    blob = hb.Blob.from_file_path(str(FONT))
    hb_font = hb.Font(hb.Face(blob))
    hb_font.set_variations({"wght": WEIGHT})

    font = instantiateVariableFont(TTFont(FONT), {"wght": WEIGHT})
    glyphs = font.getGlyphSet()
    order = font.getGlyphOrder()
    cmap = font.getBestCmap()

    dots_cache: dict[str, list[tuple[float, float]]] = {}
    radius = None

    def dots(name: str) -> list[tuple[float, float]]:
        nonlocal radius
        if name not in dots_cache:
            pen = DecomposingRecordingPen(glyphs)
            glyphs[name].draw(pen)
            centres, points = [], []
            for op, args in pen.value:
                if op == "moveTo":
                    points = [args[0]]
                elif op in ("lineTo", "qCurveTo", "curveTo"):
                    points += [p for p in args if p]
                elif op in ("closePath", "endPath"):
                    xs = [p[0] for p in points]
                    ys = [p[1] for p in points]
                    w, h = max(xs) - min(xs), max(ys) - min(ys)
                    if abs(w - h) > 2:
                        raise SystemExit(f"{name}: a contour that is not a dot")
                    r = round(w / 2)
                    if radius is None:
                        radius = r
                    elif r != radius:
                        raise SystemExit(f"{name}: a dot of radius {r}, not {radius}")
                    centres.append(((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2))
            dots_cache[name] = centres
        return dots_cache[name]

    table: dict[str, list] = {}
    top, bottom = 0, 0
    for title in collect():
        missing = [c for c in title if c != " " and ord(c) not in cmap]
        if missing:
            raise SystemExit(f"{title!r}: Modul has no {''.join(missing)!r}")
        buf = hb.Buffer()
        buf.add_str(title)
        buf.guess_segment_properties()
        hb.shape(hb_font, buf, {})
        words, word, origin, pen_x = [], [], None, 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            char = title[info.cluster]
            if char == " ":
                if word:
                    words.append((pen_x - origin, word))
                word, origin = [], None
            else:
                if origin is None:
                    origin = pen_x
                for x, y in dots(order[info.codepoint]):
                    cx = round(pen_x - origin + pos.x_offset + x)
                    cy = round(pos.y_offset + y)
                    if cx % GRID or cy % GRID:
                        raise SystemExit(f"{title!r}: a dot off the {GRID}-unit grid")
                    top, bottom = max(top, cy), min(bottom, cy)
                    word += [cx // GRID, cy // GRID]
            pen_x += pos.x_advance
        if word:
            words.append((pen_x - origin, word))
        table[title] = [[advance, coords] for advance, coords in words]

    upm = font["head"].unitsPerEm
    space = font["hmtx"][cmap[32]][0]
    box = {"upm": upm, "top": top + radius, "bottom": bottom - radius, "radius": radius, "space": space, "grid": GRID}
    body = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in table.items())
    OUT.write_text(
        "// Generated by scripts/gen-display-text.py from JetBrains Modul at weight "
        f"{WEIGHT}. Do not edit.\n"
        "// Each title is a list of words: [advance, [x, y, x, y, …]]: the advance in font units,\n"
        "// then the dot centres in grid steps, y up.\n\n"
        f"export const displayBox = {json.dumps(box)};\n\n"
        "export const displayText: Record<string, [number, number[]][]> = {\n"
        f"{body},\n}};\n"
    )
    print(f"{len(table)} titles, {OUT.stat().st_size // 1024} KB -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
