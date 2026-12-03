import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { NOW, OwnerMark, steps, t } from "@/catalog/schedule";
import { Page, Section } from "@/catalog/section";
import { Gantt } from "@/ui/gantt";

export const Route = createFileRoute("/gantt")({ component: GanttPage });

function GanttPage() {
  const [selected, setSelected] = useState("rule");
  return (
    <Page title="Gantt">
      <Section title="Today's steps: click a row to select it">
        <div className="w-full overflow-hidden rounded-md border border-separator">
          <Gantt
            aria-label="Steps today"
            from={t(11, 50)}
            to={t(18, 0)}
            now={NOW}
            listWidth={240}
            fade
            selected={selected}
            onSelect={setSelected}
            steps={steps.map((step) => ({ ...step, owner: <OwnerMark owner={step.owner} /> }))}
          />
        </div>
      </Section>
    </Page>
  );
}
