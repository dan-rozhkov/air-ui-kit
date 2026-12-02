// Fails when a cold entry is too heavy. Brotli bytes, each file counted once across
// the shell, matched layouts and the route chunk. Lazy chunks behind a click don't count.
// Reads the Vite manifest, so run it after `vite build`.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync } from "node:zlib";

// Raised from the stack default (150/50) by the owner on 2026-12-02: popup pages
// (Select, Menu) carry the UI SDK popup engine, about 20 kB Brotli.
const LIMITS = { cold: 160_000, route: 65_000, css: 20_000 };
const dist = process.argv[2] ?? "dist";
const manifest = JSON.parse(readFileSync(join(dist, ".vite/manifest.json"), "utf8"));

const sizes = new Map();
const size = (file) => {
  if (!sizes.has(file)) sizes.set(file, brotliCompressSync(readFileSync(join(dist, file))).length);
  return sizes.get(file);
};
const sum = (files) => [...files].reduce((total, file) => total + size(file), 0);

// Everything a chunk pulls in statically.
function closure(keys) {
  const seen = new Set();
  const js = new Set();
  const css = new Set();
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (chunk.file.endsWith(".css")) css.add(chunk.file);
    else js.add(chunk.file);
    for (const file of chunk.css ?? []) css.add(file);
    for (const next of chunk.imports ?? []) visit(next);
  };
  keys.forEach(visit);
  return { js, css };
}

const entries = Object.keys(manifest).filter((key) => manifest[key].isEntry);
// TanStack Router's split component chunks, with the route id as dotted segments.
const routes = Object.keys(manifest).flatMap((key) => {
  const match = /src\/routes\/(.+)\.[jt]sx\?tsr-split=component$/.exec(key);
  if (!match) return [];
  const segments = match[1]
    .replaceAll("/", ".")
    .split(".")
    .filter((s) => s !== "route");
  return [{ key, segments, name: segments.join("/") }];
});
const isLayoutOf = (a, b) =>
  a.segments.length < b.segments.length && a.segments.every((s, i) => s === b.segments[i]);

if (entries.length === 0) throw new Error("No entry in the manifest. Is build.manifest on?");
if (routes.length === 0) throw new Error("No split route chunks. Is autoCodeSplitting on?");

const shell = closure(entries);
let failed = false;
const row = (name, cold, route, css) => {
  const over = cold > LIMITS.cold || route > LIMITS.route || css > LIMITS.css;
  if (over) failed = true;
  const kb = (n) => `${(n / 1000).toFixed(1)} kB`.padStart(10);
  console.log(`${over ? "FAIL" : "ok  "} ${name.padEnd(28)}${kb(cold)}${kb(route)}${kb(css)}`);
};

console.log(
  `     ${"route".padEnd(28)}${"cold JS".padStart(10)}${"route JS".padStart(10)}${"CSS".padStart(10)}`,
);
row("(shell)", sum(shell.js), 0, sum(shell.css));
for (const route of routes) {
  const layouts = routes.filter((other) => isLayoutOf(other, route)).map((other) => other.key);
  const own = closure([...layouts, route.key]);
  const extra = [...own.js].filter((file) => !shell.js.has(file));
  row(route.name, sum(shell.js) + sum(extra), sum(extra), sum(new Set([...shell.css, ...own.css])));
}
console.log(
  `limits: cold JS ${LIMITS.cold}, route JS ${LIMITS.route}, CSS ${LIMITS.css} (Brotli bytes)`,
);
process.exit(failed ? 1 : 0);
