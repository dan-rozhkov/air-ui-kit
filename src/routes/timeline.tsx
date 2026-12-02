import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Timeline, TimelineItem } from "@/ui/timeline";

export const Route = createFileRoute("/timeline")({ component: TimelinePage });

function TimelinePage() {
  return (
    <Page title="Timeline">
      <Section title="Agent steps: Tab lands on the running step, arrow keys move">
        <Timeline aria-label="Session steps" className="w-full max-w-md">
          <TimelineItem status="complete" title="Read 6 files" time="4 s">
            CartController.kt, CartService.kt, Discount.kt and 3 more
          </TimelineItem>
          <TimelineItem status="complete" title="Edited Discount.kt" time="11 s">
            <span className="text-diff-added">+12</span>{" "}
            <span className="text-diff-removed">−9</span>
          </TimelineItem>
          <TimelineItem
            status="current"
            title="Running CartControllerTest, in progress"
            time="0:08"
          />
          <TimelineItem status="upcoming" title="Commit to fix/discount" />
        </Timeline>
      </Section>
      <Section title="Activity, without status">
        <Timeline aria-label="Activity" className="w-full max-w-md">
          <TimelineItem title="Session started" time="14:02" dateTime="2026-12-02T14:02" />
          <TimelineItem
            title="You asked to paginate orders"
            time="14:03"
            dateTime="2026-12-02T14:03"
          />
          <TimelineItem title="Changes ready for review" time="14:19" dateTime="2026-12-02T14:19" />
        </Timeline>
      </Section>
    </Page>
  );
}
