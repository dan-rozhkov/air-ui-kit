import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { type Runner, runnerGroups } from "@/catalog/routines";
import { Page, Section } from "@/catalog/section";
import { ChipPicker } from "@/ui/chip-picker";

export const Route = createFileRoute("/chip-picker")({ component: ChipPickerPage });

function ChipPickerPage() {
  const [runner, setRunner] = useState<Runner>("Codex");
  return (
    <Page title="Chip picker">
      <Section title="Who runs a step: agents and people, search inside the popup">
        <ChipPicker
          aria-label="Who reproduces the issue"
          groups={runnerGroups}
          value={runner}
          onValueChange={(value) => setRunner(value as Runner)}
          searchLabel="Search members"
          searchPlaceholder="Search members…"
        />
        <span className="text-sm text-muted">Runs as {runner}</span>
      </Section>
      <Section title="One group">
        <ChipPicker
          aria-label="Runs as"
          groups={runnerGroups.slice(0, 1)}
          defaultValue="Claude"
          searchLabel="Search agents"
          searchPlaceholder="Search agents…"
        />
      </Section>
    </Page>
  );
}
