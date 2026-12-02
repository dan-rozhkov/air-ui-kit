import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fileSuggestions } from "@/catalog/project";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { ChevronDownIcon } from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { PromptInput, PromptMessage, type PromptTrigger } from "@/ui/prompt";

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

type Agent = { name: string; logo: ReactNode };

const agents: [Agent, ...Agent[]] = [
  { name: "Claude Agent", logo: <ClaudeLogo /> },
  { name: "Codex", logo: <CodexLogo /> },
  { name: "Junie", logo: <JunieLogo /> },
  { name: "Gemini CLI", logo: <GeminiLogo /> },
];

function PromptPage() {
  const [sent, setSent] = useState<string[]>([]);
  const [agentName, setAgent] = useState<string>(agents[0].name);
  const agent = agents.find((a) => a.name === agentName) ?? agents[0];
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
                <span className="size-3 animate-spin rounded-full border-2 border-accent border-t-transparent motion-reduce:animate-none" />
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
              <Menu>
                <MenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      aria-label={`Agent: ${agent.name}`}
                      className="min-w-0 gap-1 px-2 text-muted hover:text-fg"
                    />
                  }
                >
                  {agent.logo}
                  {agent.name}
                  <ChevronDownIcon />
                </MenuTrigger>
                <MenuContent side="top" align="start">
                  {agents.map(({ name, logo }) => (
                    <MenuItem
                      key={name}
                      value={name}
                      icon={logo}
                      selected={name === agent.name}
                      onSelect={() => setAgent(name)}
                    >
                      {name}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            }
          />
        </div>
      </Section>
    </Page>
  );
}
