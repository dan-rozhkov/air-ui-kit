import type { ReactNode } from "react";
import { Avatar } from "@/ui/avatar";
import {
  BarChartIcon,
  BellIcon,
  ChecklistIcon,
  ClockIcon,
  FolderIcon,
  InboxIcon,
  PanelRightIcon,
} from "@/ui/icons";
import { Toolbar, ToolbarButton, ToolbarSeparator, ToolbarToggle } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

// The Air window frame shared by the screen mockups: the view rail on the left and
// the tool strip on the right. Each screen puts its own panels between them.

/** The signed-in person in every screen mockup. */
export const currentUser = "Lena Vogt";

export type AirView = "inbox" | "tasks" | "recent" | "projects" | "usage";

const views: { value: AirView; label: string; icon: ReactNode }[] = [
  { value: "inbox", label: "Inbox", icon: <InboxIcon /> },
  { value: "tasks", label: "Tasks", icon: <ChecklistIcon /> },
  { value: "recent", label: "Recent", icon: <ClockIcon /> },
  { value: "projects", label: "Projects", icon: <FolderIcon /> },
  { value: "usage", label: "Usage", icon: <BarChartIcon /> },
];

/**
 * Left rail: the app mark, one icon per view (the open one pressed), the user at the bottom.
 * The mark is the letter "a" in font-display: JetBrains Modul where a local stylesheet
 * loads it (src/*.local.css), the plain sans everywhere else.
 */
export function AirRail({ active }: { active: AirView }) {
  return (
    <nav aria-label="Air" className="flex w-11 shrink-0 flex-col items-center gap-1 py-1">
      <span
        aria-hidden="true"
        className="mb-1 grid size-control place-items-center font-display text-2xl leading-none"
      >
        a
      </span>
      <Toolbar aria-label="Views" orientation="vertical">
        {views.map((view) => (
          <Tooltip key={view.value} content={view.label} side="right">
            <ToolbarButton
              aria-label={view.label}
              aria-current={view.value === active ? "page" : undefined}
              className="aria-[current=page]:bg-pressed"
            >
              {view.icon}
            </ToolbarButton>
          </Tooltip>
        ))}
      </Toolbar>
      <Avatar name={currentUser} size="md" className="mt-auto mb-1" />
    </nav>
  );
}

export type SideTool<T extends string> = { value: T; label: string; icon: ReactNode };

/**
 * Right strip. On top, the toggle that shows or hides the side panel; below it, the
 * tools that open in that panel (only where a task is open); notifications at the bottom.
 */
export function SideToolbar<T extends string>({
  panel,
  tools = [],
  open,
  onToggle,
}: {
  /** The side panel's name and whether it is showing. */
  panel: { label: string; shown: boolean; onShownChange: (shown: boolean) => void };
  tools?: SideTool<T>[];
  /** The tool whose panel is showing, or null when none is. */
  open?: T | null;
  onToggle?: (tool: T) => void;
}) {
  return (
    <Toolbar aria-label="Tools" orientation="vertical" className="w-10 shrink-0 justify-start py-1">
      <Tooltip content={panel.shown ? `Hide ${panel.label}` : `Show ${panel.label}`} side="left">
        <ToolbarToggle
          aria-label={panel.label}
          pressed={panel.shown}
          onPressedChange={panel.onShownChange}
        >
          <PanelRightIcon />
        </ToolbarToggle>
      </Tooltip>
      {tools.length ? <ToolbarSeparator /> : null}
      {tools.map((tool) => (
        <Tooltip key={tool.value} content={tool.label} side="left">
          <ToolbarToggle
            aria-label={tool.label}
            pressed={open === tool.value}
            onPressedChange={() => onToggle?.(tool.value)}
          >
            {tool.icon}
          </ToolbarToggle>
        </Tooltip>
      ))}
      <span className="mt-auto" />
      <Tooltip content="Notifications" side="left">
        <ToolbarButton aria-label="Notifications">
          <BellIcon />
        </ToolbarButton>
      </Tooltip>
    </Toolbar>
  );
}
