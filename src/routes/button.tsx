import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { PlayIcon, SearchIcon, SettingsIcon } from "@/ui/icons";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/button")({ component: ButtonPage });

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function ButtonPage() {
  return (
    <Page title="Button">
      <Section title="Variants">
        <Button variant="primary">Run</Button>
        <Button>Cancel</Button>
        <Button disabled>Disabled</Button>
      </Section>
      <Section title="Pending: press and the button waits for the promise">
        <Button variant="primary" onClick={() => wait(1200)} pendingAnnouncement="Starting">
          <PlayIcon />
          Start session
        </Button>
      </Section>
      <Section title="Toolbar icons with tooltips">
        {/* The first icon, not its button, starts on the title's line. */}
        <div className="-ml-[calc((var(--spacing-control)-16px)/2)] flex gap-0.5">
          <Tooltip content="Search Everywhere">
            <Button variant="ghost" icon aria-label="Search">
              <SearchIcon />
            </Button>
          </Tooltip>
          <Tooltip content="Settings" shortcut="mod+,">
            <Button variant="ghost" icon aria-label="Settings">
              <SettingsIcon />
            </Button>
          </Tooltip>
        </div>
      </Section>
    </Page>
  );
}
