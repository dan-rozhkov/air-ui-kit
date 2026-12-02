import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { SearchIcon } from "@/ui/icons";
import { Field, FieldGrid, Input } from "@/ui/input";

export const Route = createFileRoute("/input")({ component: InputPage });

function InputPage() {
  return (
    <Page title="Input">
      <Section title="Dialog fields, label on the left">
        <FieldGrid className="w-full max-w-md">
          <Field label="Session name" inline>
            <Input placeholder="Add cart validation tests" />
          </Field>
          <Field label="Search" inline>
            <Input start={<SearchIcon />} placeholder="Files, sessions, actions" clearable />
          </Field>
          <Field label="Branch" inline invalid error="Branch name can't contain spaces">
            <Input defaultValue="fix cart" />
          </Field>
          <Field label="Worktree" inline disabled>
            <Input defaultValue="~/webshop-api" />
          </Field>
        </FieldGrid>
      </Section>
    </Page>
  );
}
