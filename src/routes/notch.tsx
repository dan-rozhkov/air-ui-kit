import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AirMark } from "@/catalog/air-shell";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { ArrowUpRightIcon, SettingsIcon } from "@/ui/icons";
import { NotchPanel } from "@/ui/notch";

export const Route = createFileRoute("/notch")({ component: NotchPage });

const items = [
  {
    id: "emails",
    title: "Check the delay email copy",
    detail: "Your review",
    status: "review" as const,
  },
  {
    id: "rule",
    title: "Pick a rounding rule for refunds",
    detail: "Your input",
    status: "needs" as const,
  },
];

function NotchPage() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <Page title="Notch panel">
      <Section title="Needs action: dark in both themes">
        <div className="grid w-full justify-items-center gap-3">
          <NotchPanel
            title="Needs action"
            items={items}
            onSelect={setOpened}
            start={<AirMark className="size-4.5 text-fg" />}
            end={
              <>
                <Button variant="ghost" icon aria-label="Open Air" className="text-muted">
                  <ArrowUpRightIcon />
                </Button>
                <Button variant="ghost" icon aria-label="Settings" className="text-muted">
                  <SettingsIcon />
                </Button>
              </>
            }
          />
          <output className="text-sm text-muted">
            {opened ? `Opened ${items.find((i) => i.id === opened)?.title}` : "Nothing opened"}
          </output>
        </div>
      </Section>
    </Page>
  );
}
