import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fileSuggestions } from "@/catalog/project";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { ChevronDownIcon } from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { PromptContext, PromptInput, PromptMessage, type PromptTrigger } from "@/ui/prompt";
import { SplitIcon } from "@/ui/icons";

export const Route = createFileRoute("/prompt")({ component: PromptPage });

const triggers: PromptTrigger[] = [
  { char: "@", items: fileSuggestions },
  {
    char: "/",
    boundary: "start",
    items: [
      { value: "plan", label: "plan", hint: "Plan before changing code" },
      { value: "review", label: "review", hint: "Review the current diff" },
      { value: "test", label: "test", hint: "Run the tests and fix failures" },
      { value: "commit", label: "commit", hint: "Commit with a message" },
    ],
  },
];

type Agent = { name: string; logo: ReactNode; models: [string, ...string[]] };

// Model names are samples for the mockup; check them against the agents' current lists.
const agents: [Agent, ...Agent[]] = [
  { name: "Claude Agent", logo: <ClaudeLogo />, models: ["Opus 5.5", "Sonnet 5.5", "Haiku 5.5"] },
  { name: "Codex", logo: <CodexLogo />, models: ["GPT-5.1-Codex", "GPT-5.1-Codex-Mini"] },
  { name: "Junie", logo: <JunieLogo />, models: ["Claude Sonnet 5.5", "GPT-5.1"] },
  { name: "Gemini CLI", logo: <GeminiLogo />, models: ["Gemini 3 Pro", "Gemini 3 Flash"] },
];

const pickerButton = "min-w-0 gap-1 px-1.5 text-muted hover:text-fg";

/** A compact menu button for the prompt footer: current value, then a chevron. */
function Picker({
  label,
  value,
  icon,
  options,
  onChange,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  options: { value: string; icon?: ReactNode }[];
  onChange: (value: string) => void;
}) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button variant="ghost" aria-label={`${label}: ${value}`} className={pickerButton} />
        }
      >
        {icon}
        {value}
        <ChevronDownIcon className="-ml-0.5" />
      </MenuTrigger>
      <MenuContent side="top" align="start" className="min-w-0">
        {options.map((o) => (
          <MenuItem
            key={o.value}
            value={o.value}
            icon={o.icon}
            selected={o.value === value}
            onSelect={() => onChange(o.value)}
          >
            {o.value}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function PromptPage() {
  const [sent, setSent] = useState<string[]>([]);
  const [agentName, setAgent] = useState<string>(agents[0].name);
  const agent = agents.find((a) => a.name === agentName) ?? agents[0];
  const [modelName, setModel] = useState<string>(agents[0].models[0]);
  const model = agent.models.includes(modelName) ? modelName : agent.models[0];
  const [running, setRunning] = useState(false);

  // The catalog has no agent: a run ends by itself after a few seconds.
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setRunning(false), 4000);
    return () => clearTimeout(timer);
  }, [running]);

  return (
    <Page title="Prompt">
      <Section title="Agent input: @ adds a file, / at the start runs a command, Enter sends">
        <div className="grid w-full max-w-xl gap-3">
          {sent.length ? (
            <ul aria-label="Sent messages" className="grid gap-2">
              {sent.map((text, i) => (
                <li key={i} className="grid justify-items-end">
                  <PromptMessage triggers={triggers} className="max-w-[85%]">
                    {text}
                  </PromptMessage>
                </li>
              ))}
            </ul>
          ) : null}
          <output className="flex h-row items-center gap-2 px-1 text-xs text-muted empty:hidden">
            {running ? (
              <>
                <span className="size-3 animate-spin rounded-full border-[1.5px] border-fg border-t-transparent motion-reduce:animate-none" />
                {agent.name} is working…
              </>
            ) : null}
          </output>
          <PromptInput
            aria-label="Message to the agent"
            placeholder="Ask the agent, @ to add files, / for commands"
            triggers={triggers}
            running={running}
            onStop={() => setRunning(false)}
            onSubmit={(text) => {
              setSent((list) => [...list, text]);
              setRunning(true);
            }}
            start={
              <>
                <Picker
                  label="Agent"
                  value={agent.name}
                  icon={agent.logo}
                  options={agents.map((a) => ({ value: a.name, icon: a.logo }))}
                  onChange={(name) => {
                    setAgent(name);
                    setModel(agents.find((a) => a.name === name)?.models[0] ?? "");
                  }}
                />
                <Picker
                  label="Model"
                  value={model}
                  options={agent.models.map((m) => ({ value: m }))}
                  onChange={setModel}
                />
              </>
            }
          />
        </div>
      </Section>
      <Section title="Pinned context: the step selected on a canvas, with a close button">
        <ContextExample />
      </Section>
    </Page>
  );
}

function ContextExample() {
  const [pinned, setPinned] = useState(true);
  return (
    <PromptInput
      aria-label="Message about the step"
      placeholder={pinned ? "Ask about or change Review…" : "Ask about the workflow…"}
      triggers={[]}
      onSubmit={() => {}}
      className="w-full max-w-md"
      context={
        pinned ? (
          <PromptContext icon={<SplitIcon />} title="Review" onRemove={() => setPinned(false)}>
            Review every PR against the approved spec as an independent reviewer: read the diff, run
            the tests, and leave comments the builder can act on.
          </PromptContext>
        ) : null
      }
    />
  );
}
