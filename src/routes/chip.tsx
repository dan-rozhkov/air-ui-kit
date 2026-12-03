import { createFileRoute } from "@tanstack/react-router";
import { AgentMark } from "@/catalog/agents";
import { Page, Section } from "@/catalog/section";
import { Avatar } from "@/ui/avatar";
import { Chip, ChipButton } from "@/ui/chip";
import { DocumentIcon, HashIcon, IssueIcon } from "@/ui/icons";

export const Route = createFileRoute("/chip")({ component: ChipPage });

function ChipPage() {
  return (
    <Page title="Chip">
      <Section title="What a step or a run refers to">
        <Chip icon={<AgentMark name="Claude" className="size-4 [&_svg]:size-2.5" />}>Claude</Chip>
        <Chip icon={<Avatar name="Mira Holm" size="sm" className="size-4 text-[7px]" />}>
          Mira Holm
        </Chip>
        <Chip icon={<HashIcon />}>shop-api-bugs</Chip>
        <Chip icon={<IssueIcon />}>GitHub #341</Chip>
        <Chip>Text only</Chip>
      </Section>
      <Section title="Opens a picker">
        <ChipButton icon={<DocumentIcon />}>Triage runbook</ChipButton>
        <ChipButton icon={<AgentMark name="Junie" className="size-4 [&_svg]:size-2.5" />}>
          Junie
        </ChipButton>
      </Section>
    </Page>
  );
}
