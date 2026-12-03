import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { StatusIcon, statusLabels, type WorkStatus } from "@/ui/status-icon";

export const Route = createFileRoute("/status")({ component: StatusPage });

const all = Object.keys(statusLabels) as WorkStatus[];

function StatusPage() {
  return (
    <Page title="Status icon">
      <Section title="Task and step statuses">
        <ul aria-label="Statuses" className="grid gap-2 text-sm">
          {all.map((status) => (
            <li key={status} className="flex items-center gap-2.5">
              <StatusIcon status={status} label={statusLabels[status]} />
              <span aria-hidden="true">{statusLabels[status]}</span>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}
