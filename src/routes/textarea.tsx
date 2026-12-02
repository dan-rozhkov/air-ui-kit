import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Field } from "@/ui/input";
import { Textarea } from "@/ui/textarea";

export const Route = createFileRoute("/textarea")({ component: TextareaPage });

function TextareaPage() {
  return (
    <Page title="Textarea">
      <Section title="Grows with its text, up to ten lines">
        <div className="grid w-full max-w-md gap-4">
          <Field label="Task" description="The agent reads this before it starts.">
            <Textarea defaultValue="Discounts are rounded per item, so a cart of 3 items can be off by a cent." />
          </Field>
          <Field label="Acceptance criteria" error="Add at least one criterion." invalid>
            <Textarea placeholder="One per line" />
          </Field>
          <Field label="Notes" disabled>
            <Textarea defaultValue="Locked while the session runs." />
          </Field>
        </div>
      </Section>
    </Page>
  );
}
