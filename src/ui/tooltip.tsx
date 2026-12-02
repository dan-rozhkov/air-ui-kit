import {
  Tooltip as SdkTooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import type { ReactElement, ReactNode } from "react";

type TooltipProps = {
  /** The control. It receives the trigger's props, so it must forward them to its element. */
  children: ReactElement;
  content: ReactNode;
  /** Like "mod+s". Shown for the platform, not bound. */
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
};

/** ToolTip: Gray3 card, Gray4 border, muted shortcut. */
export function Tooltip({ children, content, shortcut, side = "bottom" }: TooltipProps) {
  return (
    <SdkTooltip shortcut={shortcut}>
      <TooltipTrigger render={children} />
      <TooltipContent
        side={side}
        sideOffset={6}
        className="z-50 flex items-center gap-2 rounded-md border border-tooltip-border bg-tooltip px-2.5 py-1.5 text-sm text-tooltip-fg shadow-md transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0"
      >
        {content}
        {shortcut ? <TooltipShortcut className="text-tooltip-muted" /> : null}
      </TooltipContent>
    </SdkTooltip>
  );
}
