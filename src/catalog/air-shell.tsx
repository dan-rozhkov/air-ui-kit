import type { ReactNode } from "react";
import { ScreenLink, type ScreenPath } from "@/catalog/screen";
import { Avatar } from "@/ui/avatar";
import { cn, focusRing } from "@/ui/cn";
import {
  BarChartIcon,
  BellIcon,
  ChecklistIcon,
  FolderIcon,
  InboxIcon,
  PanelRightIcon,
  RepeatIcon,
  SplitIcon,
} from "@/ui/icons";
import { Toolbar, ToolbarButton, ToolbarSeparator, ToolbarToggle } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

// The Air window frame shared by the screen mockups: the view rail on the left and
// the tool strip on the right. Each screen puts its own panels between them.

/** The signed-in person in every screen mockup. */
export const currentUser = "Lena Vogt";

export type AirView = "inbox" | "tasks" | "workflows" | "projects" | "routines" | "usage";

/** `to`: the screen the view opens, where the kit has one. */
const views: { value: AirView; label: string; icon: ReactNode; to?: ScreenPath }[] = [
  { value: "inbox", label: "Inbox", icon: <InboxIcon />, to: "/inbox" },
  { value: "tasks", label: "Tasks", icon: <ChecklistIcon />, to: "/schedule" },
  { value: "workflows", label: "Workflows", icon: <SplitIcon />, to: "/workflows" },
  { value: "projects", label: "Projects", icon: <FolderIcon />, to: "/overview" },
  { value: "routines", label: "Routines", icon: <RepeatIcon />, to: "/routines" },
  { value: "usage", label: "Usage", icon: <BarChartIcon />, to: "/usage" },
];

// The letter "a" from JetBrains Modul (the Air display face) at weight 250, kept as an
// outline so it shows everywhere without loading the font. Font units, y up.
const markPath =
  "M135 50Q135 68 144 83Q152 98 167 106Q182 115 200 115Q218 115 233 106Q248 98 256 83Q265 68 265 50Q265 32 256 17Q248 2 233 -6Q218 -15 200 -15Q182 -15 167 -6Q152 2 144 17Q135 32 135 50ZM335 50Q335 68 344 83Q352 98 367 106Q382 115 400 115Q418 115 433 106Q448 98 456 83Q465 68 465 50Q465 32 456 17Q448 2 433 -6Q418 -15 400 -15Q382 -15 367 -6Q352 2 344 17Q335 32 335 50ZM35 150Q35 168 44 183Q52 198 67 206Q82 215 100 215Q118 215 133 206Q148 198 156 183Q165 168 165 150Q165 132 156 117Q148 102 133 94Q118 85 100 85Q82 85 67 94Q52 102 44 117Q35 132 35 150ZM135 250Q135 268 144 283Q152 298 167 306Q182 315 200 315Q218 315 233 306Q248 298 256 283Q265 268 265 250Q265 232 256 217Q248 202 233 194Q218 185 200 185Q182 185 167 194Q152 202 144 217Q135 232 135 250ZM135 450Q135 468 144 483Q152 498 167 506Q182 515 200 515Q218 515 233 506Q248 498 256 483Q265 468 265 450Q265 432 256 417Q248 402 233 394Q218 385 200 385Q182 385 167 394Q152 402 144 417Q135 432 135 450ZM335 450Q335 468 344 483Q352 498 367 506Q382 515 400 515Q418 515 433 506Q448 498 456 483Q465 468 465 450Q465 432 456 417Q448 402 433 394Q418 385 400 385Q382 385 367 394Q352 402 344 417Q335 432 335 450ZM435 150Q435 168 444 183Q452 198 467 206Q482 215 500 215Q518 215 533 206Q548 198 556 183Q565 168 565 150Q565 132 556 117Q548 102 533 94Q518 85 500 85Q482 85 467 94Q452 102 444 117Q435 132 435 150ZM435 250Q435 268 444 283Q452 298 467 306Q482 315 500 315Q518 315 533 306Q548 298 556 283Q565 268 565 250Q565 232 556 217Q548 202 533 194Q518 185 500 185Q482 185 467 194Q452 202 444 217Q435 232 435 250ZM435 350Q435 368 444 383Q452 398 467 406Q482 415 500 415Q518 415 533 406Q548 398 556 383Q565 368 565 350Q565 332 556 317Q548 302 533 294Q518 285 500 285Q482 285 467 294Q452 302 444 317Q435 332 435 350ZM235 50Q235 68 244 83Q252 98 267 106Q282 115 300 115Q318 115 333 106Q348 98 356 83Q365 68 365 50Q365 32 356 17Q348 2 333 -6Q318 -15 300 -15Q282 -15 267 -6Q252 2 244 17Q235 32 235 50ZM235 450Q235 468 244 483Q252 498 267 506Q282 515 300 515Q318 515 333 506Q348 498 356 483Q365 468 365 450Q365 432 356 417Q348 402 333 394Q318 385 300 385Q282 385 267 394Q252 402 244 417Q235 432 235 450ZM235 250Q235 268 244 283Q252 298 267 306Q282 315 300 315Q318 315 333 306Q348 298 356 283Q365 268 365 250Q365 232 356 217Q348 202 333 194Q318 185 300 185Q282 185 267 194Q252 202 244 217Q235 232 235 250ZM335 250Q335 268 344 283Q352 298 367 306Q382 315 400 315Q418 315 433 306Q448 298 456 283Q465 268 465 250Q465 232 456 217Q448 202 433 194Q418 185 400 185Q382 185 367 194Q352 202 344 217Q335 232 335 250ZM435 50Q435 68 444 83Q452 98 467 106Q482 115 500 115Q518 115 533 106Q548 98 556 83Q565 68 565 50Q565 32 556 17Q548 2 533 -6Q518 -15 500 -15Q482 -15 467 -6Q452 2 444 17Q435 32 435 50Z";

/** The app mark at the top of the rail: decorative, so screen readers skip it. */
export function AirMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="35 -515 530 530" fill="currentColor" className={className}>
      <path transform="scale(1 -1)" d={markPath} />
    </svg>
  );
}

/**
 * Left rail: the app mark, which opens a new task, one icon per view (the open one
 * pressed), the user at the bottom.
 */
export function AirRail({ active }: { active: AirView | "new-task" }) {
  return (
    // Both strips keep the Comfortable spacing at either density.
    <nav
      aria-label="Air"
      data-density="comfortable"
      className="flex w-11 shrink-0 flex-col items-center gap-1 py-1"
    >
      <Tooltip content="New task" side="right">
        <ScreenLink
          to="/new-task"
          aria-label="New task"
          aria-current={active === "new-task" ? "page" : undefined}
          className={cn(
            "mb-1 grid size-control place-items-center rounded-md hover:bg-hover aria-[current=page]:bg-pressed",
            focusRing,
          )}
        >
          <AirMark className="size-4.5" />
        </ScreenLink>
      </Tooltip>
      <Toolbar aria-label="Views" orientation="vertical">
        {views.map((view) => (
          <Tooltip key={view.value} content={view.label} side="right">
            <ToolbarButton
              render={view.to ? <ScreenLink to={view.to} /> : undefined}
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
  notifications,
}: {
  /** The side panel's name and whether it is showing. Leave it out where there is no side panel. */
  panel?: { label: string; shown: boolean; onShownChange: (shown: boolean) => void };
  tools?: SideTool<T>[];
  /** The tool whose panel is showing, or null when none is. */
  open?: T | null;
  onToggle?: (tool: T) => void;
  /** Where the screen shows a notifications panel: the bell turns it on and off. */
  notifications?: { shown: boolean; onShownChange: (shown: boolean) => void };
}) {
  return (
    <Toolbar
      aria-label="Tools"
      orientation="vertical"
      data-density="comfortable"
      className="w-10 shrink-0 justify-start py-1"
    >
      {panel ? (
        <Tooltip content={panel.shown ? `Hide ${panel.label}` : `Show ${panel.label}`} side="left">
          <ToolbarToggle
            aria-label={panel.label}
            pressed={panel.shown}
            onPressedChange={panel.onShownChange}
          >
            <PanelRightIcon />
          </ToolbarToggle>
        </Tooltip>
      ) : null}
      {panel && tools.length ? <ToolbarSeparator /> : null}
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
        {notifications ? (
          <ToolbarToggle
            aria-label="Notifications"
            pressed={notifications.shown}
            onPressedChange={notifications.onShownChange}
          >
            <BellIcon />
          </ToolbarToggle>
        ) : (
          <ToolbarButton aria-label="Notifications">
            <BellIcon />
          </ToolbarButton>
        )}
      </Tooltip>
    </Toolbar>
  );
}
