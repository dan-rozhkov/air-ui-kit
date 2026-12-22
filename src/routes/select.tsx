import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { WorkerIcon, workerNames } from "@/catalog/workflows";
import { Select } from "@/ui/select";

export const Route = createFileRoute("/select")({ component: SelectPage });

const agents = [
  { value: "claude", label: "Claude" },
  { value: "junie", label: "Junie" },
  { value: "codex", label: "Codex" },
  { value: "copilot", label: "GitHub Copilot", disabled: true },
];

const models = [
  { value: "opus", label: "Opus 5.5" },
  { value: "sonnet", label: "Sonnet 5.5" },
  { value: "haiku", label: "Haiku 5.5" },
];

function SelectPage() {
  return (
    <Page title="Select">
      <Section title="Drop-down list">
        <Select aria-label="Agent" options={agents} defaultValue="claude" />
        <Select aria-label="Model" options={models} placeholder="Choose a model" />
        <Select
          aria-label="Region"
          options={[{ value: "eu", label: "EU" }]}
          defaultValue="eu"
          disabled
        />
      </Section>
      <Section title="Options with an icon: who owns a workflow step">
        <Select
          aria-label="Owner"
          className="w-56"
          defaultValue="Reviewer"
          options={workerNames.map((name) => ({
            value: name,
            label: name,
            icon: <WorkerIcon name={name} />,
          }))}
        />
      </Section>
    </Page>
  );
}
