import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { fileSuggestions } from "@/catalog/project";
import { claudeModels, permissionModes, shopApiTasks } from "@/catalog/session";
import { PanelHeader } from "@/catalog/work";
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

// The New task page of Air: the active tasks on the left, and in the middle the form
// that starts one: repository and branch, the prompt, the agent, model and permission
// mode. The app mark at the top of the rail opens it from every screen.

// ---------- Sample data ----------

const groups: { repo: string; tasks: Task[] }[] = [
  {
    repo: "acme/shop-api",
    tasks: shopApiTasks(),
  },
  {
    repo: "acme/storefront",
    tasks: [
      {
        value: "dark-checkout",
        title: "Add a dark theme to checkout",
        status: "running",
        icon: <ClaudeLogo />,
        meta: "air/dark-checkout · 3m",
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
      <PanelHeader title="Tasks" />
      <div className="grid px-pad pb-2">
        {/* This screen is the new task, so the button shows as pressed and goes nowhere. */}
        <Button
          variant="ghost"
          aria-current="page"
          className="-mx-2.5 justify-start gap-2 border-0 bg-pressed px-2.5"
        >
          <PlusIcon />
          New task
        </Button>
      </div>
      <div className="mx-pad border-t border-separator" />
      <div className="flex items-center gap-1 px-pad pt-2">
        <Button variant="ghost" className="-ml-2.5 min-w-0 gap-1 border-0 px-2.5">
          All tasks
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

// ---------- Middle: the New task form ----------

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
  const [model, setModel] = useState<string>(claudeModels[0]);
  const [mode, setMode] = useState<string>("Plan");
  const agentIcon = agentList.find((a) => a.name === agent)?.icon;
  return (
    <section
      aria-label="New task form"
      className="flex min-w-0 flex-1 flex-col items-center justify-center overflow-auto rounded-lg border border-separator bg-panel px-8 pb-[10vh]"
    >
      <div className="grid w-full max-w-[720px] gap-3">
        <h1 className="text-lg">
          <DisplayText>new task</DisplayText>
        </h1>
        {/* Pulled out by the button's padding and border and the icon's own 2px inset. */}
        <div className="-ml-2.25 flex items-center gap-1">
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
                options={claudeModels.map((m) => ({ value: m }))}
                onChange={setModel}
                muted
              />
              <Picker
                label="Permission mode"
                value={mode}
                options={permissionModes.map((m) => ({ value: m }))}
                onChange={setMode}
                muted
              />
            </>
          }
        />
      </div>
    </section>
  );
}

// ---------- Screen ----------

function NewTaskPage() {
  return (
    <ScreenPage title="New task screen" testId="new-task-screen" ownHeading>
      <AirRail active="new-task" />
      <TasksSidebar />
      <NewTaskForm />
      <SideToolbar />
    </ScreenPage>
  );
}
