import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Checkbox } from "@/ui/checkbox";

export const Route = createFileRoute("/checkbox")({ component: CheckboxPage });

function CheckboxPage() {
  return (
    <Page title="Checkbox">
      <Section title="States">
        <Checkbox defaultChecked>Run tests after changes</Checkbox>
        <Checkbox defaultChecked="indeterminate">Some files</Checkbox>
        <Checkbox>Use worktree</Checkbox>
        <Checkbox disabled>Cloud agent</Checkbox>
      </Section>
    </Page>
  );
}
