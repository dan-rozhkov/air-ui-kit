import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { toast, Toaster } from "@/ui/toast";

export const Route = createFileRoute("/toast")({ component: ToastPage });

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function ToastPage() {
  return (
    <Page title="Toast">
      <Section title="Notifications, bottom right: hover the stack to expand it">
        <Button
          onClick={() =>
            toast.success("Task finished", {
              description: "Fix discount rounding is ready for review.",
              action: { label: "Show diff" },
            })
          }
        >
          Task finished
        </Button>
        <Button
          onClick={() =>
            toast.error("Automation failed", {
              description: "Nightly dependency check stopped at step 3.",
            })
          }
        >
          Automation failed
        </Button>
        <Button
          onClick={() => toast.info("Invite sent", { description: "Aiko Sato and Ben Okafor." })}
        >
          Invite sent
        </Button>
        <Button
          onClick={() =>
            toast.promise(wait(1500), {
              loading: "Saving environment snapshot…",
              success: "Snapshot saved",
              error: "Snapshot failed",
            })
          }
        >
          Snapshot
        </Button>
      </Section>
      <Toaster />
    </Page>
  );
}
