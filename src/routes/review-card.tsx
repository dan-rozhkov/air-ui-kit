import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { DocumentIcon, MailIcon, PullRequestIcon } from "@/ui/icons";
import { ReviewCard } from "@/ui/review-card";

export const Route = createFileRoute("/review-card")({ component: ReviewCardPage });

function ReviewCardPage() {
  return (
    <Page title="Review card">
      <Section title="Deliverable review">
        <ReviewCard
          className="w-full"
          source={{ icon: <MailIcon />, label: "Order delay email sequence" }}
          kind="Deliverable review"
          kindIcon={<DocumentIcon />}
          title="Review: Order delay emails, 3-email sequence"
          description="Three emails for buyers whose order slips, from the first heads-up to the refund offer, in the voice guide's tone."
          actions={
            <>
              <Button>Request changes</Button>
              <Button variant="primary">Approve</Button>
            </>
          }
        />
      </Section>
      <Section title="Merge approval with a due date">
        <ReviewCard
          className="w-full"
          source={{ icon: <PullRequestIcon />, label: "Ship the cart API timeout fix" }}
          kind="Merge approval"
          kindIcon={<Badge tone="warning">Today</Badge>}
          title="Merge shop-api #312 into main"
          description="Raises the cart API timeout to 8s and retries once."
          actions={
            <>
              <Button>Request changes</Button>
              <Button variant="primary">Approve</Button>
            </>
          }
        />
      </Section>
    </Page>
  );
}
