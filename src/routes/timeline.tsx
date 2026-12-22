import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { CommitIcon, FileIcon, PencilIcon, TerminalIcon } from "@/ui/icons";
import { Timeline, TimelineItem } from "@/ui/timeline";

export const Route = createFileRoute("/timeline")({ component: TimelinePage });

const testOutput = `CartControllerTest > applies percent discount FAILED
    expected: <89.99> but was: <89.98>
        at CartControllerTest.kt:42
CartControllerTest > rounds half up FAILED
    expected: <10.05> but was: <10.04>
        at CartControllerTest.kt:58

14 tests completed, 2 failed`;

function Diff({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="tabular-nums">
      <span className="text-diff-added">+{added}</span>{" "}
      <span className="text-diff-removed">−{removed}</span>
    </span>
  );
}

function TimelinePage() {
  return (
    <Page title="Timeline">
      <Section title="Agent steps: Tab lands on the running step, arrow keys move">
        <Timeline aria-label="Session steps" className="w-full max-w-md">
          <TimelineItem status="complete" icon={<FileIcon />} title="Read 6 files" time="4s">
            CartController.kt, CartService.kt, Discount.kt, Order.kt, OrderController.kt and
            CartControllerTest.kt
          </TimelineItem>
          <TimelineItem
            status="complete"
            icon={<PencilIcon />}
            title="Edited Discount.kt"
            time="11s"
          >
            <Diff added={12} removed={9} />
          </TimelineItem>
          <TimelineItem
            status="failed"
            icon={<TerminalIcon />}
            title="CartControllerTest failed, 2 of 14"
            time="23s"
            details={testOutput}
          >
            Rounding still truncates instead of rounding half up
          </TimelineItem>
          <TimelineItem
            status="complete"
            icon={<PencilIcon />}
            title="Edited Discount.kt"
            time="6s"
          >
            <Diff added={3} removed={1} />
          </TimelineItem>
          <TimelineItem
            status="current"
            icon={<TerminalIcon />}
            title="Running CartControllerTest, in progress"
            time="0:08"
          />
          <TimelineItem status="upcoming" icon={<CommitIcon />} title="Commit to fix/discount" />
        </Timeline>
      </Section>
      <Section title="Activity, without status">
        <Timeline aria-label="Activity" className="w-full max-w-md">
          <TimelineItem title="Session started" time="2:02 PM" dateTime="2026-12-02T14:02" />
          <TimelineItem
            title="You asked to paginate orders"
            time="2:03 PM"
            dateTime="2026-12-02T14:03"
          />
          <TimelineItem
            title="Changes ready for review"
            time="2:19 PM"
            dateTime="2026-12-02T14:19"
          />
        </Timeline>
      </Section>
    </Page>
  );
}
