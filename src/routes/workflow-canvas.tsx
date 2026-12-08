import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { gates, WorkerIcon } from "@/catalog/workflows";
import { Page, Section } from "@/catalog/section";
import { Chip } from "@/ui/chip";
import { SplitIcon } from "@/ui/icons";
import { SegmentedControl } from "@/ui/segmented";
import {
  WorkflowCanvas,
  type WorkflowDirection,
  type WorkflowEdge,
  type WorkflowNode,
} from "@/ui/workflow-canvas";

export const Route = createFileRoute("/workflow-canvas")({ component: WorkflowCanvasPage });

const nodes: WorkflowNode[] = [
  {
    id: "report",
    title: "Read the report",
    lane: 0.5,
    row: 0,
    end: <Chip icon={<WorkerIcon name="On-call" />}>On-call</Chip>,
    detail: "Find the failing test in the CI run and the commit where it started.",
  },
  {
    id: "repro",
    title: "Reproduce",
    lane: 0.5,
    row: 1,
    end: <Chip icon={<WorkerIcon name="Tester" />}>Tester</Chip>,
    gate: gates.judgment,
    detail: "Run the test fifty times on main and count the failures.",
  },
  {
    id: "flaky",
    title: "Flaky?",
    lane: 0.5,
    row: 2,
    end: <Chip icon={<SplitIcon />}>Decision</Chip>,
    branches: [
      { id: "flaky", label: "Flaky" },
      { id: "otherwise", label: "Otherwise" },
    ],
    detail: "A test that fails some runs and passes others is flaky.",
  },
  {
    id: "quarantine",
    title: "Quarantine the test",
    lane: 0,
    row: 3,
    end: <Chip icon={<WorkerIcon name="Tester" />}>Tester</Chip>,
    gate: gates.check,
    detail: "Move the test to the quarantine suite and open an issue for its owner.",
  },
  {
    id: "fix",
    title: "Fix the code",
    lane: 1,
    row: 3,
    end: <Chip icon={<WorkerIcon name="Coder" />}>Coder</Chip>,
    gate: gates.ci,
    detail: "Fix the code the test caught, not the test, unless the test is wrong.",
  },
];

const edges: WorkflowEdge[] = [
  { from: "report", to: "repro" },
  { from: "repro", to: "flaky" },
  { from: "flaky", to: "quarantine", branch: "flaky" },
  { from: "flaky", to: "fix", branch: "otherwise" },
  { from: "fix", to: "repro", kind: "return" },
];

function WorkflowCanvasPage() {
  const [selected, setSelected] = useState<string | null>("flaky");
  const [direction, setDirection] = useState<WorkflowDirection>("down");
  const [view, setView] = useState("compact");
  return (
    <Page title="Workflow canvas">
      <Section title="Steps on lanes and rows: a decision with two outcomes, a dashed return on fail">
        <div className="grid w-full gap-3">
          <div className="flex gap-2">
            <SegmentedControl
              aria-label="Direction"
              value={direction}
              onValueChange={(v) => setDirection(v as WorkflowDirection)}
              options={[
                { value: "down", label: "Top to bottom" },
                { value: "right", label: "Left to right" },
              ]}
            />
            <SegmentedControl
              aria-label="View"
              value={view}
              onValueChange={setView}
              options={[
                { value: "compact", label: "Compact" },
                { value: "detailed", label: "Detailed" },
              ]}
            />
          </div>
          <div className="overflow-auto rounded-md bg-bg bg-[radial-gradient(circle,var(--color-border)_0.5px,transparent_0.75px)] bg-size-[16px_16px]">
            <WorkflowCanvas
              aria-label="Failing test steps"
              nodes={nodes}
              edges={edges}
              selected={selected}
              onSelect={setSelected}
              direction={direction}
              detailed={view === "detailed"}
              zoom={0.9}
              className="mx-auto"
            />
          </div>
        </div>
      </Section>
    </Page>
  );
}
