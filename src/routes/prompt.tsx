import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { fileSuggestions } from "@/catalog/project";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { ArrowUpIcon, ChevronDownIcon, PlusIcon, SparkleIcon } from "@/ui/icons";
import { PromptInput, type PromptTrigger } from "@/ui/prompt";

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

function PromptPage() {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <Page title="Prompt">
      <Section title="Agent input: @ adds a file, / at the start runs a command, Enter sends">
        <div className="grid w-full max-w-xl gap-3">
          {sent.length ? (
            <ul aria-label="Sent messages" className="grid gap-2">
              {sent.map((text, i) => (
                <li
                  key={i}
                  className="justify-self-end rounded-lg bg-hover px-3 py-1.5 whitespace-pre-wrap"
                >
                  {text}
                </li>
              ))}
            </ul>
          ) : null}
          <PromptInput
            aria-label="Message to the agent"
            placeholder="Ask the agent, @ to add files, / for commands"
            triggers={triggers}
            onSubmit={(text) => setSent((list) => [...list, text])}
            start={
              <>
                <Button variant="ghost" icon aria-label="Attach">
                  <PlusIcon />
                </Button>
                <Button variant="ghost" className="min-w-0 gap-1 px-2 text-muted">
                  <SparkleIcon />
                  Claude Agent
                  <ChevronDownIcon />
                </Button>
              </>
            }
            end={
              <Button variant="primary" icon aria-label="Send" className="rounded-full">
                <ArrowUpIcon />
              </Button>
            }
          />
        </div>
      </Section>
    </Page>
  );
}
