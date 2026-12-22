import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { Progress } from "@/ui/progress";

export const Route = createFileRoute("/progress")({ component: ProgressPage });

const steps = [
  "Pulling the image",
  "Cloning shop-api",
  "Running startup script",
  "Indexing",
  "Ready",
];

function ProgressPage() {
  const [step, setStep] = useState<number | null>(null);

  // Creating an environment: unknown at first, then step by step.
  useEffect(() => {
    if (step === null || step >= steps.length) return;
    const t = setTimeout(() => setStep(step + 1), step === 0 ? 1500 : 700);
    return () => clearTimeout(t);
  }, [step]);

  const done = step !== null && step >= steps.length;
  return (
    <Page title="Progress">
      <Section title="Creating a cloud environment">
        <div className="grid w-full max-w-md gap-4">
          <Progress
            label={
              step === null
                ? "Cloud environment"
                : step === 0
                  ? "Requesting a machine…"
                  : (steps[Math.min(step, steps.length) - 1] ?? "Ready")
            }
            value={step === null ? 0 : step === 0 ? null : step}
            max={steps.length}
            status={done ? "passed" : "running"}
            valueText={
              step === null
                ? "Not started"
                : step
                  ? `${Math.min(step, steps.length)} of ${steps.length}`
                  : undefined
            }
          />
          <div>
            <Button onClick={() => setStep(0)} disabled={step !== null && !done}>
              {done ? "Create again" : "Create environment"}
            </Button>
          </div>
        </div>
      </Section>
      <Section title="Finished runs">
        <div className="grid w-full max-w-md gap-4">
          <Progress
            label="Review: files viewed"
            value={7}
            max={7}
            status="passed"
            valueText="7 of 7"
          />
          <Progress
            label="Nightly dependency check"
            value={3}
            max={5}
            status="failed"
            valueText="Stopped at step 3 of 5"
          />
        </div>
      </Section>
      <Section title="Running, length unknown">
        <Progress label="Indexing" value={null} className="max-w-md" />
      </Section>
    </Page>
  );
}
