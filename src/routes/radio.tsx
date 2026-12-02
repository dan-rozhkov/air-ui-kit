import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { RadioGroup } from "@/ui/radio";

export const Route = createFileRoute("/radio")({ component: RadioPage });

function RadioPage() {
  const [env, setEnv] = useState("worktree");
  return (
    <Page title="Radio group">
      <Section title="What to do with the changes, for a pull request trigger">
        <RadioGroup
          aria-label="What to do with the changes"
          defaultValue="none"
          options={[
            { value: "none", label: "No code changes" },
            { value: "source", label: "Push to the source branch" },
            {
              value: "new",
              label: "Push to a new branch",
              disabled: true,
              description: "Not available for pull request events",
            },
            {
              value: "pr",
              label: "Create a PR",
              disabled: true,
              description: "Not available for pull request events",
            },
            { value: "instructions", label: "As the instructions say" },
          ]}
        />
      </Section>
      <Section title="Where the task runs: cards for a few big choices">
        <div className="grid w-full gap-2">
          <RadioGroup
            aria-label="Environment"
            variant="cards"
            value={env}
            onValueChange={setEnv}
            options={[
              {
                value: "local",
                label: "Local Workspace",
                description: "Edits your checkout directly.",
              },
              {
                value: "worktree",
                label: "Git Worktree",
                description: "A separate branch folder, your branch stays as it is.",
              },
              {
                value: "docker",
                label: "Docker",
                description: "Runs in a container from the project's image.",
              },
              {
                value: "cloud",
                label: "Cloud",
                description: "Runs on JetBrains servers, keeps going when you close Air.",
              },
            ]}
            className="w-full"
          />
        </div>
      </Section>
    </Page>
  );
}
