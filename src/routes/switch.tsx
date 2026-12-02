import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Switch } from "@/ui/switch";

export const Route = createFileRoute("/switch")({ component: SwitchPage });

function SwitchPage() {
  return (
    <Page title="Switch">
      <Section title="Environment settings">
        <div className="grid gap-4">
          <Switch defaultChecked description="Let the agent reach package registries and the web.">
            Internet access
          </Switch>
          <Switch description="Email the creator when a run fails.">Failure emails</Switch>
          <Switch
            defaultChecked
            disabled
            description="Your organization turned this on for every project."
          >
            Audit log
          </Switch>
        </div>
      </Section>
    </Page>
  );
}
