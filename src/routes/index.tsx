import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";

export const Route = createFileRoute("/")({ component: Tokens });

const families = ["gray", "blue", "green", "red", "yellow", "orange", "purple", "teal"];
const steps = Array.from({ length: 14 }, (_, i) => i + 1);

const semantic = [
  ["bg", "Editor"],
  ["panel", "Tool windows, toolbars"],
  ["surface", "Popups, inputs"],
  ["hover", "Hover"],
  ["selection", "Selected row"],
  ["border", "Control border"],
  ["separator", "Separator"],
  ["accent", "Primary action, focus"],
  ["text", "Text"],
  ["text-muted", "Secondary text"],
  ["error", "Error"],
  ["success", "Success"],
];

function Tokens() {
  return (
    <Page title="Tokens">
      <Section title="Semantic: switch the theme in the header to compare">
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
          {semantic.map(([name, use]) => (
            <div key={name} className="flex items-center gap-2">
              <span
                className="size-8 shrink-0 rounded-md border border-separator"
                style={{ background: `var(--${name})` }}
              />
              <span className="grid">
                <code className="font-mono text-xs">--{name}</code>
                <span className="text-xs text-muted">{use}</span>
              </span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Int UI palette (from expUI_*.theme.json)">
        <div className="grid w-full gap-1">
          {families.map((f) => (
            <div key={f} className="grid grid-cols-[64px_repeat(14,1fr)] items-center gap-1">
              <span className="text-xs text-muted capitalize">{f}</span>
              {steps.map((s) => (
                <span
                  key={s}
                  title={`--${f}-${s}`}
                  className="h-6 rounded-sm"
                  style={{ background: `var(--${f}-${s}, transparent)` }}
                />
              ))}
            </div>
          ))}
        </div>
      </Section>
    </Page>
  );
}
