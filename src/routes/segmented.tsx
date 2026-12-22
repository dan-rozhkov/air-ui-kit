import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { SegmentedControl } from "@/ui/segmented";

export const Route = createFileRoute("/segmented")({ component: SegmentedPage });

function SegmentedPage() {
  const [scope, setScope] = useState("project");
  return (
    <Page title="Segmented control">
      <Section title="Environment scope: arrow keys move the choice">
        <div className="grid gap-2">
          <SegmentedControl
            aria-label="Scope"
            value={scope}
            onValueChange={setScope}
            options={[
              { value: "personal", label: "Personal" },
              { value: "project", label: "Project" },
            ]}
          />
          <p className="text-xs text-muted" aria-live="polite">
            {scope === "project" ? "Everyone in shop-api can use it" : "Only you can use it"}
          </p>
        </div>
      </Section>
      <Section title="Project sections">
        <div className="max-w-full overflow-x-auto">
          <SegmentedControl
            aria-label="Project section"
            defaultValue="automations"
            options={[
              { value: "automations", label: "Automations" },
              { value: "environments", label: "Environments" },
              { value: "connectors", label: "Connectors" },
              { value: "billing", label: "Billing", disabled: true },
            ]}
          />
        </div>
      </Section>
    </Page>
  );
}
