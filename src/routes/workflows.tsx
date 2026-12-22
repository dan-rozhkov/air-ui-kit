import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { ScreenPage } from "@/catalog/screen";
import { PanelHeader } from "@/catalog/work";
import {
  type ChatLine,
  gates,
  type GateKind,
  knowledgeOptions,
  skillOptions,
  type Workflow,
  type WorkflowStep,
  type WorkerName,
  WorkerIcon,
  workerNames,
  workflows,
} from "@/catalog/workflows";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { Chip } from "@/ui/chip";
import { cn, focusRing } from "@/ui/cn";
import { ChevronDownIcon, CloseIcon, MinusIcon, PlusIcon, SplitIcon } from "@/ui/icons";
import { Field } from "@/ui/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { PromptContext, PromptInput, PromptMessage } from "@/ui/prompt";
import { Select } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";
import { WorkflowCanvas, type WorkflowEdge, type WorkflowNode } from "@/ui/workflow-canvas";

export const Route = createFileRoute("/workflows")({ component: WorkflowsPage });

// The Air Teams workflow editor: the chat that builds the workflow, the steps drawn on a
// canvas, and the selected step's settings. A change on the right redraws the canvas.

/** The chat that built the workflow; the field asks about the step selected on the canvas. */
function WorkflowChat({ workflow, selected }: { workflow: Workflow; selected?: WorkflowStep }) {
  const [sent, setSent] = useState<ChatLine[]>([]);
  const [unpinned, setUnpinned] = useState<string | null>(null);
  const pinned = selected && unpinned !== selected.id ? selected : undefined;
  const triggers = [
    {
      char: "@",
      items: workflow.steps.map((s) => ({
        value: s.id,
        label: s.title,
        icon: <WorkerIcon name={s.owner} />,
        hint: s.owner,
      })),
    },
  ];
  return (
    <section
      aria-label="Workflow chat"
      className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <PanelHeader title="Workflow agent" />
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
        <ol aria-label="Messages" className="grid gap-4 px-pad pt-2 pb-4">
          {[...workflow.chat, ...sent].map((line, i) => (
            <li
              key={i}
              className={cn("text-sm leading-relaxed", line.from === "you" && "flex justify-end")}
            >
              {line.from === "you" ? (
                <PromptMessage triggers={triggers} className="max-w-[80%]">
                  {line.text}
                </PromptMessage>
              ) : (
                <p className="text-pretty">{line.text}</p>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div className="px-pad pb-pad">
        <PromptInput
          aria-label="Message"
          placeholder={
            pinned ? `Ask about or change “${pinned.title}”…` : "Ask about the workflow…"
          }
          triggers={triggers}
          onSubmit={(text) => setSent((list) => [...list, { from: "you", text }])}
          context={
            pinned ? (
              <PromptContext
                icon={<SplitIcon />}
                title={pinned.title}
                onRemove={() => setUnpinned(pinned.id)}
              >
                {pinned.instructions}
              </PromptContext>
            ) : null
          }
        />
      </div>
    </section>
  );
}

/** A label with an add button, then the chips it holds, each with its own remove button. */
function ChipList({
  label,
  items,
  options,
  onChange,
}: {
  label: string;
  items: string[];
  options: string[];
  onChange: (items: string[]) => void;
}) {
  const left = options.filter((o) => !items.includes(o));
  return (
    <section aria-label={label} className="grid gap-1">
      <div className="flex h-row items-center">
        <h3 className="text-sm">{label}</h3>
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                icon
                aria-label={`Add to ${label}`}
                disabled={!left.length}
                className="-mr-1.5 ml-auto"
              />
            }
          >
            <PlusIcon />
          </MenuTrigger>
          <MenuContent align="end">
            {left.map((o) => (
              <MenuItem key={o} value={o} onSelect={() => onChange([...items, o])}>
                {o}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      </div>
      {items.length ? (
        <ul className="flex flex-wrap gap-1">
          {items.map((item) => (
            <li key={item}>
              <Chip
                onRemove={() => onChange(items.filter((i) => i !== item))}
                removeLabel={`Remove ${item}`}
              >
                {item}
              </Chip>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">None</p>
      )}
    </section>
  );
}

const gateOptions = [
  { value: "none", label: "None" },
  ...Object.entries(gates).map(([value, gate]) => ({ value, label: gate.label })),
];

/** The selected step's settings. */
function StepSettings({
  step,
  steps,
  onChange,
  onClose,
}: {
  step: WorkflowStep;
  steps: WorkflowStep[];
  onChange: (patch: Partial<WorkflowStep>) => void;
  onClose: () => void;
}) {
  // Steps are listed in flow order, so the ones before this one are the earlier steps.
  const earlier = steps.slice(
    0,
    steps.findIndex((s) => s.id === step.id),
  );
  return (
    <section
      aria-label="Step settings"
      className="flex w-[340px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <PanelHeader
        title={step.title}
        actions={
          <Tooltip content="Close">
            <ToolbarButton aria-label="Close step settings" onClick={onClose}>
              <CloseIcon />
            </ToolbarButton>
          </Tooltip>
        }
      />
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-pad pt-1.5 pb-pad">
        <Field label="Owner">
          <Select
            aria-label="Owner"
            value={step.owner}
            onValueChange={(v) => v && onChange({ owner: v as WorkerName })}
            options={workerNames.map((name) => ({
              value: name,
              label: name,
              icon: <WorkerIcon name={name} />,
            }))}
          />
        </Field>
        <Field label="Instructions">
          <Textarea
            defaultValue={step.instructions}
            onBlur={(e) =>
              e.currentTarget.value !== step.instructions &&
              onChange({ instructions: e.currentTarget.value })
            }
          />
        </Field>
        <Field label="Gate">
          <Select
            aria-label="Gate"
            value={step.gate}
            onValueChange={(v) => v && onChange({ gate: v as GateKind })}
            options={gateOptions}
          />
        </Field>
        <Field label="On fail, return to">
          <Select
            aria-label="On fail, return to"
            value={step.returnTo ?? "none"}
            onValueChange={(v) => onChange({ returnTo: !v || v === "none" ? null : v })}
            options={[
              { value: "none", label: "None" },
              ...earlier.map((s) => ({ value: s.id, label: s.title })),
            ]}
          />
        </Field>
        <ChipList
          label="Skills"
          items={step.skills}
          options={skillOptions}
          onChange={(skills) => onChange({ skills })}
        />
        <ChipList
          label="Knowledge"
          items={step.knowledge}
          options={knowledgeOptions}
          onChange={(knowledge) => onChange({ knowledge })}
        />
        <Checkbox
          checked={!!step.decidedBy}
          onCheckedChange={(on) => onChange({ decidedBy: on ? "auto" : undefined })}
        >
          Route by condition
        </Checkbox>
        {step.decidedBy ? (
          <Field label="Decided by">
            <Select
              aria-label="Decided by"
              value={step.decidedBy}
              onValueChange={(v) => v && onChange({ decidedBy: v as WorkflowStep["decidedBy"] })}
              options={[
                { value: "auto", label: "Automatic" },
                { value: "lead", label: "Lead agent" },
                { value: "person", label: "A person" },
              ]}
            />
          </Field>
        ) : null}
      </div>
    </section>
  );
}

const zoomSteps = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25];

/** The canvas panel: the workflow picker and zoom on top, the steps under them. */
function CanvasPanel({
  workflow,
  onWorkflow,
  steps,
  selected,
  onSelect,
}: {
  workflow: Workflow;
  onWorkflow: (id: string) => void;
  steps: WorkflowStep[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [zoom, setZoom] = useState(0.9);
  const at = zoomSteps.indexOf(zoom);
  const nodes: WorkflowNode[] = steps.map((s) => ({
    id: s.id,
    title: s.title,
    lane: s.lane,
    row: s.row,
    end: s.branches ? (
      <Chip icon={<SplitIcon />}>Decision</Chip>
    ) : (
      <Chip icon={<WorkerIcon name={s.owner} />}>{s.owner}</Chip>
    ),
    gate: s.branches || s.gate === "none" ? undefined : gates[s.gate],
    branches: s.branches?.map((b) => ({ id: b.id, label: b.label })),
  }));
  const edges: WorkflowEdge[] = steps.flatMap((s) => [
    ...s.next.map((to) => ({ from: s.id, to })),
    ...(s.branches ?? []).map((b) => ({ from: s.id, to: b.to, branch: b.id })),
    ...(s.returnTo ? [{ from: s.id, to: s.returnTo, kind: "return" as const }] : []),
  ]);
  return (
    <section
      aria-label="Workflow"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-inset">
        <Menu>
          <MenuTrigger
            render={
              <button
                type="button"
                aria-label={`Workflow: ${workflow.name}`}
                className={cn(
                  "flex h-control min-w-0 items-center gap-1.5 rounded-md px-2.5 hover:bg-hover data-open:bg-hover",
                  focusRing,
                )}
              />
            }
          >
            <h2 className="truncate text-sm font-semibold">{workflow.name}</h2>
            <ChevronDownIcon className="shrink-0 text-muted" />
          </MenuTrigger>
          <MenuContent align="start">
            {workflows.map((w) => (
              <MenuItem
                key={w.id}
                value={w.id}
                selected={w.id === workflow.id}
                onSelect={() => onWorkflow(w.id)}
              >
                {w.name}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <Toolbar aria-label="Zoom" className="ml-auto">
          <Tooltip content="Zoom out">
            <ToolbarButton
              aria-label="Zoom out"
              disabled={at <= 0}
              onClick={() => setZoom(zoomSteps[at - 1] ?? zoom)}
            >
              <MinusIcon />
            </ToolbarButton>
          </Tooltip>
          <output
            aria-label="Zoom level"
            className="w-10 text-center text-xs text-muted tabular-nums"
          >
            {Math.round(zoom * 100)}%
          </output>
          <Tooltip content="Zoom in">
            <ToolbarButton
              aria-label="Zoom in"
              disabled={at >= zoomSteps.length - 1}
              onClick={() => setZoom(zoomSteps[at + 1] ?? zoom)}
            >
              <PlusIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </header>
      {/* A fine dot grid marks the canvas. */}
      <div className="min-h-0 flex-1 overflow-auto border-t border-separator bg-[radial-gradient(circle,var(--color-border)_0.5px,transparent_0.75px)] bg-size-[16px_16px]">
        <WorkflowCanvas
          aria-label={`${workflow.name} steps`}
          nodes={nodes}
          edges={edges}
          selected={selected}
          onSelect={onSelect}
          zoom={zoom}
          className="mx-auto"
        />
      </div>
    </section>
  );
}

const firstSelected: Record<string, string> = { hotfix: "payments" };

function WorkflowsPage() {
  const [workflowId, setWorkflowId] = useState("hotfix");
  const workflow = workflows.find((w) => w.id === workflowId) ?? (workflows[0] as Workflow);
  const [edited, setEdited] = useState<Record<string, WorkflowStep[]>>({});
  const steps = edited[workflow.id] ?? workflow.steps;
  const [selection, setSelection] = useState<Record<string, string>>({});
  const selected =
    selection[workflow.id] ?? firstSelected[workflow.id] ?? workflow.steps[0]?.id ?? null;
  const step = steps.find((s) => s.id === selected);
  const [settings, setSettings] = useState(true);

  const change = (patch: Partial<WorkflowStep>) =>
    setEdited((all) => ({
      ...all,
      [workflow.id]: steps.map((s) => (s.id === step?.id ? { ...s, ...patch } : s)),
    }));

  return (
    <ScreenPage title="Workflow screen" testId="workflow-screen">
      <AirRail active="workflows" />
      <WorkflowChat key={`chat-${workflow.id}`} workflow={{ ...workflow, steps }} selected={step} />
      <CanvasPanel
        key={`canvas-${workflow.id}`}
        workflow={workflow}
        onWorkflow={setWorkflowId}
        steps={steps}
        selected={selected}
        onSelect={(id) => {
          setSelection((all) => ({ ...all, [workflow.id]: id }));
          setSettings(true);
        }}
      />
      {settings && step ? (
        <StepSettings
          key={step.id}
          step={step}
          steps={steps}
          onChange={change}
          onClose={() => setSettings(false)}
        />
      ) : null}
      <SideToolbar
        panel={{ label: "Step settings", shown: settings, onShownChange: setSettings }}
      />
    </ScreenPage>
  );
}
