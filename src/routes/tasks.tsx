import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { type Task, TaskList } from "@/ui/task-list";

export const Route = createFileRoute("/tasks")({ component: TasksPage });

const tasks: Task[] = [
  {
    value: "rounding",
    title: "Fix discount rounding",
    status: "running",
    icon: <ClaudeLogo />,
    meta: "Git Worktree · fix/discount · 4m",
  },
  {
    value: "ktor",
    title: "Upgrade Ktor to 3.2",
    status: "input",
    icon: <CodexLogo />,
    meta: "Docker · Needs permission to run Gradle",
  },
  {
    value: "env",
    title: "Create cloud environment",
    status: "starting",
    icon: <JunieLogo />,
    meta: "Cloud · shop-api · just now",
  },
  {
    value: "pr482",
    title: "Review PR #482",
    status: "done",
    icon: <ClaudeLogo />,
    meta: "Cloud · 3 comments · 12:40 PM",
  },
  {
    value: "docs",
    title: "Write docs for cart API",
    status: "suspended",
    icon: <GeminiLogo />,
    meta: "Cloud · Resume before 2:30 PM",
  },
  {
    value: "flaky",
    title: "Find the flaky OrderTest",
    status: "problem",
    icon: <CodexLogo />,
    meta: "Cloud · Startup script exited with code 1",
  },
  {
    value: "old",
    title: "Migrate to Gradle 9",
    status: "archived",
    icon: <JunieLogo />,
    meta: "Nov 28",
  },
];

function TasksPage() {
  const [value, setValue] = useState("rounding");
  return (
    <Page title="Task list">
      <Section title="Tasks sidebar: arrow keys select, typing jumps to a title">
        <div className="grid w-full gap-2">
          <TaskList
            aria-label="Tasks"
            tasks={tasks}
            value={value}
            onValueChange={setValue}
            className="w-full max-w-md"
          />
          <p className="text-xs text-muted" aria-live="polite">
            Open: {tasks.find((t) => t.value === value)?.title}
          </p>
        </div>
      </Section>
    </Page>
  );
}
