import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AgentMark } from "@/catalog/agents";
import { Page, Section } from "@/catalog/section";
import { Avatar } from "@/ui/avatar";
import { Chip, ChipButton } from "@/ui/chip";
import { DocumentIcon, HashIcon, IssueIcon } from "@/ui/icons";

export const Route = createFileRoute("/chip")({ component: ChipPage });

function ChipPage() {
  const [skills, setSkills] = useState(["pr-monitoring", "autobuild-qa", "kotlin-style"]);
  return (
    <Page title="Chip">
      <Section title="What a step or a run refers to">
        <Chip icon={<AgentMark name="Claude" className="size-4 [&_svg]:size-2.5" />}>Claude</Chip>
        <Chip icon={<Avatar name="Mira Holm" size="sm" className="size-4" />}>Mira Holm</Chip>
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
      <Section title="Removable: a skill a step uses">
        {skills.length ? (
          skills.map((skill) => (
            <Chip
              key={skill}
              onRemove={() => setSkills((all) => all.filter((s) => s !== skill))}
              removeLabel={`Remove ${skill}`}
            >
              {skill}
            </Chip>
          ))
        ) : (
          <button
            type="button"
            className="text-sm text-link"
            onClick={() => setSkills(["pr-monitoring", "autobuild-qa", "kotlin-style"])}
          >
            Put the skills back
          </button>
        )}
      </Section>
    </Page>
  );
}
