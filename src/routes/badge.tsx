import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { AvatarGroup } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { SparkleIcon } from "@/ui/icons";

export const Route = createFileRoute("/badge")({ component: BadgePage });

const tasks = [
  {
    name: "Fix discount rounding",
    repo: "shop-api",
    status: (
      <Badge tone="info" busy>
        Running
      </Badge>
    ),
    who: ["Mira Holm"],
  },
  {
    name: "Upgrade Ktor to 3.2",
    repo: "shop-api",
    status: <Badge tone="success">Done</Badge>,
    who: ["Air Mate"],
  },
  {
    name: "Review PR #418",
    repo: "web-shop",
    status: <Badge tone="error">Failed</Badge>,
    who: ["Tomás Rey", "Air Mate"],
  },
  {
    name: "Nightly dependency check",
    repo: "web-shop",
    status: <Badge>Suspended</Badge>,
    who: ["Aiko Sato"],
  },
  {
    name: "Docs for cart API",
    repo: "shop-api",
    status: <Badge>Archived</Badge>,
    who: ["Ben Okafor"],
  },
];

function BadgePage() {
  return (
    <Page title="Badge">
      <Section title="Tones">
        <Badge tone="info" busy>
          Running
        </Badge>
        <Badge tone="success">Done</Badge>
        <Badge tone="error">Failed</Badge>
        <Badge tone="warning">Input required</Badge>
        <Badge>Suspended</Badge>
        <Badge>Archived</Badge>
        <Badge tone="info">Admin</Badge>
        <Badge>Member</Badge>
      </Section>
      <Section title="Cloud tasks">
        <ul
          aria-label="Tasks"
          className="grid w-full grid-cols-[minmax(0,1fr)] divide-y divide-separator"
        >
          {tasks.map((t) => (
            <li key={t.name} className="flex h-10 items-center gap-2">
              <SparkleIcon className="shrink-0 text-muted" />
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="truncate">{t.name}</span>
                <span className="truncate text-xs text-muted">{t.repo}</span>
              </span>
              <span className="ml-auto flex items-center gap-3">
                <AvatarGroup names={t.who} size="sm" />
                <span className="flex w-24 justify-end">{t.status}</span>
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}
