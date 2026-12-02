import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Meter } from "@/ui/meter";

export const Route = createFileRoute("/meter")({ component: MeterPage });

function MeterPage() {
  return (
    <Page title="Meter">
      <Section title="AI credits this month and context window">
        <div className="grid w-full max-w-md gap-5">
          <Meter label="Project credits" value={4200} max={10000} valueText="4,200 of 10,000" />
          <Meter label="Your credits" value={820} max={1000} valueText="820 of 1,000" />
          <Meter label="Context window" value={186} max={200} valueText="186k of 200k tokens" />
        </div>
      </Section>
    </Page>
  );
}
