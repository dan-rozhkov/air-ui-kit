import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { fileSuggestions } from "@/catalog/project";
import { ScreenPage, useOpenScreen } from "@/catalog/screen";
import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { Button } from "@/ui/button";
import { DisplayText } from "@/ui/display-text";
import {
  BranchIcon,
  ChevronDownIcon,
  FilterIcon,
  PlusIcon,
  RepoIcon,
  SearchIcon,
} from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { PromptInput, type PromptTrigger } from "@/ui/prompt";
import { type Task, TaskList } from "@/ui/task-list";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/new-task")({ component: NewTaskPage });

// The New Task page of Air: the active tasks on the left, and in the middle the form
// that starts one: repository and branch, the prompt, the agent, model and permission
// mode. The app mark at the top of the rail opens it from every screen.

// ---------- Sample data ----------

const groups: { repo: string; tasks: Task[] }[] = [
  {
    repo: "acme/shop-api",
    tasks: [
      {
        value: "rounding",
        title: "Fix discount rounding",
        status: "input",
        icon: <ClaudeLogo />,
        meta: "air/fix-discount-rounding · +23 −6",
      },
      {
        value: "orders",
        title: "Paginate the orders endpoint",
        status: "done",
        icon: <CodexLogo />,
        meta: "Review required · +128 −14",
      },
      {
        value: "ktor",
        title: "Upgrade Ktor to 3.2",
        status: "running",
        icon: <JunieLogo />,
        meta: "air/upgrade-ktor · 12 min",
      },
    ],
  },
  {
    repo: "acme/storefront",
    tasks: [
      {
        value: "dark-checkout",
        title: "Add a dark theme to checkout",
        status: "running",
        icon: <ClaudeLogo />,
        meta: "air/dark-checkout · 3 min",
      },
      {
        value: "cart-docs",
        title: "Document the cart API",
        status: "suspended",
        icon: <GeminiLogo />,
        meta: "Resume or add a follow-up",
      },
    ],
  },
];

const repos = ["shop-api", "storefront", "payments-service", "design-tokens"];
const branches = ["main", "develop", "release/2.4"];
const agentList: { name: string; icon: ReactNode }[] = [
  { name: "Claude", icon: <ClaudeLogo /> },
  { name: "Codex", icon: <CodexLogo /> },
  { name: "Junie", icon: <JunieLogo /> },
  { name: "Gemini", icon: <GeminiLogo /> },
];
const models = ["Opus 5 Medium", "Opus 5 High", "Sonnet 5 Medium", "Haiku 5"];
const modes = ["Plan", "Ask Permission", "Auto-Edit", "Full Access"];

const triggers: PromptTrigger[] = [
  {
    char: "@",
    items: fileSuggestions,
  },
  {
    char: "/",
    boundary: "start",
    items: [
      { value: "plan", label: "plan", hint: "Plan before changing code" },
      { value: "review", label: "review", hint: "Review the open pull request" },
    ],
  },
];

// ---------- Left: active tasks ----------

function TasksSidebar() {
  const openScreen = useOpenScreen();
  const [selected, setSelected] = useState<string>();
  return (
    <aside
      aria-label="Tasks"
      className="flex w-[300px] shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="grid gap-1 px-pad pt-3 pb-2">
        <h2 className="text-sm font-semibold">Tasks</h2>
        {/* This screen is the new task, so the button shows as pressed and goes nowhere. */}
        <Button
          variant="ghost"
          aria-current="page"
          className="-mx-2.5 justify-start gap-2 border-0 bg-pressed px-2.5"
        >
          <PlusIcon />
          New Task
        </Button>
      </header>
      <div className="mx-pad border-t border-separator" />
      <div className="flex items-center gap-1 px-pad pt-2">
        <Button variant="ghost" className="-ml-2.5 min-w-0 gap-1 border-0 px-2.5">
          All Tasks
          <ChevronDownIcon className="size-3.5 text-muted" />
        </Button>
        <Toolbar aria-label="Task list" className="ml-auto -mr-1.5">
          <Tooltip content="Search tasks">
            <ToolbarButton aria-label="Search tasks">
              <SearchIcon />
            </ToolbarButton>
          </Tooltip>
          <Tooltip content="Filter">
            <ToolbarButton aria-label="Filter">
              <FilterIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </div>
      {/* Each group's list keeps its own selection, so only the last one picked shows. */}
      <div className="min-h-0 overflow-auto pb-2">
        {groups.map((group) => (
          <section key={group.repo} aria-label={group.repo}>
            <h3 className="flex h-row items-center gap-1 px-pad pt-2 text-xs font-normal text-muted">
              {group.repo}
              <ChevronDownIcon className="size-3" />
            </h3>
            <TaskList
              aria-label={`${group.repo} tasks`}
              tasks={group.tasks}
              value={group.tasks.some((t) => t.value === selected) ? selected : ""}
              onValueChange={setSelected}
              // Only the agent chat screen exists, so every task opens it.
              onOpen={() => openScreen("/chat")}
              className="px-inset"
            />
          </section>
        ))}
      </div>
    </aside>
  );
}

// ---------- Middle: the New Task form ----------

/** A ghost button that opens a picker: the value, then a chevron. */
function PickerButton({
  label,
  muted = false,
  children,
}: {
  label: string;
  muted?: boolean;
  children: ReactNode;
}) {
  return (
    <MenuTrigger
      render={
        <Button
          variant="ghost"
          aria-label={label}
          className={muted ? "min-w-0 gap-1 px-1.5 text-muted" : "min-w-0 gap-1.5 px-1.5"}
        />
      }
    >
      {children}
      <ChevronDownIcon className="size-3 text-muted" />
    </MenuTrigger>
  );
}

/** One picker: a button with the value, a menu that picks one. */
function Picker({
  label,
  value,
  options,
  onChange,
  icon,
  muted,
}: {
  label: string;
  value: string;
  options: { value: string; icon?: ReactNode }[];
  onChange: (value: string) => void;
  icon?: ReactNode;
  muted?: boolean;
}) {
  return (
    <Menu>
      <PickerButton label={`${label}: ${value}`} muted={muted}>
        {icon}
        {value}
      </PickerButton>
      <MenuContent>
        {options.map((option) => (
          <MenuItem
            key={option.value}
            value={option.value}
            icon={option.icon}
            selected={option.value === value}
            onSelect={() => onChange(option.value)}
          >
            {option.value}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function NewTaskForm() {
  const openScreen = useOpenScreen();
  const [repo, setRepo] = useState("shop-api");
  const [branch, setBranch] = useState("main");
  const [agent, setAgent] = useState("Claude");
  const [model, setModel] = useState("Opus 5 Medium");
  const [mode, setMode] = useState("Plan");
  const agentIcon = agentList.find((a) => a.name === agent)?.icon;
  return (
    <main
      aria-label="New task"
      className="flex min-w-0 flex-1 flex-col items-center justify-center overflow-auto rounded-lg border border-separator bg-panel px-8 pb-[10vh]"
    >
      <div className="grid w-full max-w-[720px] gap-3">
        <h1 className="text-lg">
          <DisplayText>new task</DisplayText>
        </h1>
        <div className="-ml-1.5 flex items-center gap-1">
          <Picker
            label="Repository"
            value={repo}
            options={repos.map((r) => ({ value: r, icon: <RepoIcon /> }))}
            onChange={setRepo}
            icon={<RepoIcon className="text-muted" />}
          />
          <Picker
            label="Branch"
            value={branch}
            options={branches.map((b) => ({ value: b, icon: <BranchIcon /> }))}
            onChange={setBranch}
            icon={<BranchIcon className="text-muted" />}
          />
        </div>
        <PromptInput
          well
          aria-label="Task"
          placeholder="Describe the task, @ for files, / for commands"
          triggers={triggers}
          onSubmit={() => openScreen("/chat")}
          start={
            <>
              <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-separator" />
              <Picker
                label="Agent"
                value={agent}
                options={agentList.map((a) => ({ value: a.name, icon: a.icon }))}
                onChange={setAgent}
                icon={<span className="flex text-muted [&_svg]:size-3.5">{agentIcon}</span>}
                muted
              />
              <Picker
                label="Model"
                value={model}
                options={models.map((m) => ({ value: m }))}
                onChange={setModel}
                muted
              />
              <Picker
                label="Permission mode"
                value={mode}
                options={modes.map((m) => ({ value: m }))}
                onChange={setMode}
                muted
              />
            </>
          }
        />
      </div>
    </main>
  );
}

// ---------- Screen ----------

function NewTaskPage() {
  return (
    <ScreenPage title="New task screen" testId="new-task-screen">
      <AirRail active="new-task" />
      <TasksSidebar />
      <NewTaskForm />
      <SideToolbar />
    </ScreenPage>
  );
}
