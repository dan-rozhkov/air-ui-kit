import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Accordion, AccordionItem } from "@/ui/accordion";
import { Field, Input } from "@/ui/input";
import { Switch } from "@/ui/switch";
import { Textarea } from "@/ui/textarea";

export const Route = createFileRoute("/accordion")({ component: AccordionPage });

function AccordionPage() {
  return (
    <Page title="Accordion">
      <Section title="New automation: sections open independently">
        <Accordion multiple defaultValue={["instructions"]} className="w-full max-w-lg">
          <AccordionItem value="instructions" title="Instructions">
            <Textarea
              aria-label="Instructions"
              defaultValue="Review every pull request against main. Comment only on bugs and missing tests."
            />
          </AccordionItem>
          <AccordionItem value="triggers" title="Triggers" hint="GitHub · pull request opened">
            <Field label="Branch filter">
              <Input defaultValue="main" />
            </Field>
          </AccordionItem>
          <AccordionItem value="connectors" title="Connectors" hint="2 enabled">
            <Switch defaultChecked>GitHub</Switch>
            <Switch defaultChecked>Jira</Switch>
          </AccordionItem>
          <AccordionItem value="notifications" title="Notifications" disabled hint="Admins only">
            <span />
          </AccordionItem>
        </Accordion>
      </Section>
    </Page>
  );
}
