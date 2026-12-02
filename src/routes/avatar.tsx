import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { members, people } from "@/catalog/team";
import { Avatar, AvatarGroup } from "@/ui/avatar";
import { Badge } from "@/ui/badge";

export const Route = createFileRoute("/avatar")({ component: AvatarPage });

function AvatarPage() {
  return (
    <Page title="Avatar">
      <Section title="Sizes: 20px in rows, 24px in headers, 32px in profiles">
        <Avatar name="Mira Holm" size="sm" />
        <Avatar name="Mira Holm" />
        <Avatar name="Mira Holm" size="lg" />
        <Avatar name="Air Mate" size="lg" />
      </Section>
      <Section title="Group: who works on a task">
        <AvatarGroup names={people.map((p) => p.name)} />
        <AvatarGroup names={people.slice(0, 2).map((p) => p.name)} size="sm" />
      </Section>
      <Section title="Project members">
        <ul aria-label="Members" className="grid w-full max-w-md divide-y divide-separator">
          {members.map((m) => (
            <li key={m.email} className="flex h-10 items-center gap-2">
              <Avatar name={m.name} />
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate">{m.name}</span>
                <span className="truncate text-xs text-muted">{m.email}</span>
              </span>
              <Badge tone={m.role === "Admin" ? "info" : "neutral"} className="ml-auto">
                {m.role}
              </Badge>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}
