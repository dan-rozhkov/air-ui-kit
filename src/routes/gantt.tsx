import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { NOW, OwnerMark, plan as initialPlan, steps, t } from "@/catalog/schedule";
import { Page, Section } from "@/catalog/section";
import { Gantt } from "@/ui/gantt";
import { Switch } from "@/ui/switch";

export const Route = createFileRoute("/gantt")({ component: GanttPage });

function GanttPage() {
  const [selected, setSelected] = useState("rule");
  const [plan, setPlan] = useState(initialPlan);
  const [planSelected, setPlanSelected] = useState("patch");
  const [dependencies, setDependencies] = useState(false);
  return (
    <Page title="Gantt">
      <Section title="Today's steps: click a row to select it">
        <div className="w-full overflow-x-auto rounded-md border border-separator">
          <Gantt
            className="min-w-[560px]"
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
      <Section title="Dependencies: drag a bar, or focus a row and press ← →, to move a step">
        <Switch checked={dependencies} onCheckedChange={setDependencies}>
          Show dependencies
        </Switch>
        <div className="w-full overflow-x-auto rounded-md border border-separator">
          <Gantt
            className="min-w-[560px]"
            aria-label="Rounding fix plan"
            heading="Step"
            from={t(11, 50)}
            to={t(19, 0)}
            tick={60}
            now={NOW}
            listWidth={180}
            dependencies={dependencies}
            selected={planSelected}
            onSelect={setPlanSelected}
            onMove={(id, start, end) =>
              setPlan((all) => all.map((step) => (step.id === id ? { ...step, start, end } : step)))
            }
            steps={plan.map((step) => ({ ...step, owner: <OwnerMark owner={step.owner} /> }))}
          />
        </div>
      </Section>
    </Page>
  );
}
