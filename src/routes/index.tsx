import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";

export const Route = createFileRoute("/")({ component: Tokens });

const families = ["gray", "blue", "green", "red", "yellow", "orange", "purple", "teal"];
const steps = Array.from({ length: 14 }, (_, i) => i + 1);

const semantic = [
  ["bg", "Layer 0: window, page"],
  ["panel", "Layer 1: panel in the window"],
  ["card", "Layer 2: card in a panel"],
  ["popup", "Menus, selects, toasts"],
  ["surface", "Inputs, secondary buttons"],
  ["hover", "Hover"],
  ["selection", "Selected row"],
  ["border", "Control border"],
  ["separator", "Separator"],
  ["accent", "Primary action"],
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
                className="size-8 shrink-0 rounded-md border border-border"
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
                  // A step the theme lacks is unset, which drops both declarations: no swatch.
                  // The edge keeps the end greys visible on the panel.
                  style={{
                    background: `var(--${f}-${s})`,
                    boxShadow: `inset 0 0 0 1px color-mix(in srgb, var(--${f}-${s}), var(--text) 20%)`,
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </Section>
    </Page>
  );
}
