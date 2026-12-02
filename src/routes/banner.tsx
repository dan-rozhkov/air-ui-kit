import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Banner, BannerAction } from "@/ui/banner";

export const Route = createFileRoute("/banner")({ component: BannerPage });

function BannerPage() {
  const [suspended, setSuspended] = useState(true);
  return (
    <Page title="Banner">
      <Section title="Above a task: what happened and what you can do">
        <div className="grid w-full gap-2">
          {suspended ? (
            <Banner
              tone="info"
              actions={<BannerAction onClick={() => setSuspended(false)}>Resume</BannerAction>}
            >
              The environment was suspended after 75 minutes without activity.
            </Banner>
          ) : (
            <Banner tone="success" onClose={() => setSuspended(true)}>
              Environment resumed. The agent picks up where it stopped.
            </Banner>
          )}
          <Banner
            tone="warning"
            title="80% of this month's project credits used"
            actions={<BannerAction>See usage</BannerAction>}
          >
            Cloud tasks stop when the limit is reached. An admin can raise it in JetBrains Console.
          </Banner>
          <Banner
            tone="error"
            title="Problem: startup script exited with code 1"
            actions={<BannerAction>Show log</BannerAction>}
          >
            npm ci couldn't reach the registry. Turn on Internet access in the environment settings.
          </Banner>
        </div>
      </Section>
    </Page>
  );
}
