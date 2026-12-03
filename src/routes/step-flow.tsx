import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { runnerIcon } from "@/catalog/routines";
import { Page, Section } from "@/catalog/section";
import { Chip, ChipButton } from "@/ui/chip";
import {
  BellIcon,
  BoltIcon,
  ClockIcon,
  CommentIcon,
  DocumentIcon,
  PencilIcon,
  SplitIcon,
} from "@/ui/icons";
import { AddStep, Step, StepFlow, StepList, StepOutcome, StepToken } from "@/ui/step-flow";

export const Route = createFileRoute("/step-flow")({ component: StepFlowPage });

function StepFlowPage() {
  const [selected, setSelected] = useState<string | null>("read");
  const select = (id: string) => () => setSelected(selected === id ? null : id);
  return (
    <Page title="Step flow">
      <Section title="A routine's steps: trigger, actions, an outcome step with branches">
        <div className="w-full max-w-lg">
          <StepFlow aria-label="Actions">
            <Step
              icon={<BoltIcon />}
              label="An issue in GitHub is opened"
              title={
                <>
                  An issue in <StepToken>GitHub</StepToken>
                  <StepToken>is opened</StepToken>
                </>
              }
              selected={selected === "trigger"}
              onSelect={select("trigger")}
            />
            <Step
              icon={<DocumentIcon />}
              title="Read a document"
              end={<ChipButton icon={<DocumentIcon />}>Triage runbook</ChipButton>}
              selected={selected === "read"}
              onSelect={select("read")}
            />
            <Step
              icon={<SplitIcon />}
              title="Review and choose one outcome"
              end={<Chip icon={runnerIcon("Claude")}>Claude</Chip>}
              selected={selected === "choose"}
              onSelect={select("choose")}
            >
              <StepOutcome
                outcome="Clear fix"
                action="Draft a PR"
                end={<Chip icon={runnerIcon("Junie")}>Junie</Chip>}
              />
              <StepOutcome
                outcome="Not a bug"
                action="Answer and close"
                end={<Chip icon={runnerIcon("Claude")}>Claude</Chip>}
              />
            </Step>
            <Step
              icon={<BellIcon />}
              title="Notify a person"
              end={<Chip icon={runnerIcon("Mira Holm")}>Mira Holm</Chip>}
              selected={selected === "notify"}
              onSelect={select("notify")}
            />
            <AddStep />
          </StepFlow>
        </div>
      </Section>
      <Section title="Step list: the same steps summed up in a message">
        <StepList
          aria-label="Routine steps"
          className="w-full max-w-sm gap-1"
          steps={[
            { icon: <ClockIcon />, title: "Every weekday at 9:00 AM CET" },
            { icon: <PencilIcon />, title: "Fix what it can", end: "Claude" },
            { icon: <SplitIcon />, title: "Review and choose one outcome", end: "2 outcomes" },
            { icon: <CommentIcon />, title: "Post the result", end: "#shop-api-bugs" },
          ]}
        />
      </Section>
    </Page>
  );
}
