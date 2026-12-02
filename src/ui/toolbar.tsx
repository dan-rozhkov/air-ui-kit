import { Toggle } from "@ui-sdk/react/toggle";
import {
  Toolbar as SdkToolbar,
  ToolbarButton as SdkToolbarButton,
  ToolbarSeparator as SdkToolbarSeparator,
} from "@ui-sdk/react/toolbar";
import type { ComponentProps } from "react";
import { buttonClass } from "./button";
import { cn } from "./cn";

// Tool window header: 28px ghost icon buttons, arrow keys move between them.
export function Toolbar({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkToolbar>, "className"> & { className?: string }) {
  return (
    <SdkToolbar
      className={cn("flex items-center gap-0.5 data-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}

/** Icon button in a toolbar. Give it an aria-label. */
export function ToolbarButton({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkToolbarButton>, "className"> & { className?: string }) {
  return (
    <SdkToolbarButton
      className={cn(buttonClass({ variant: "ghost", icon: true }), className)}
      {...props}
    />
  );
}

/** Toolbar toggle, like Show Diff: pressed gets ActionButton.pressedBackground. */
export function ToolbarToggle({
  className,
  ...props
}: Omit<ComponentProps<typeof Toggle>, "className"> & { className?: string }) {
  return (
    <SdkToolbarButton
      render={
        <Toggle
          className={cn(
            buttonClass({ variant: "ghost", icon: true }),
            "data-pressed:bg-pressed data-pressed:text-fg",
            className,
          )}
          {...props}
        />
      }
    />
  );
}

export function ToolbarSeparator() {
  return (
    <SdkToolbarSeparator className="mx-1 h-4 w-px shrink-0 bg-separator data-[orientation=horizontal]:mx-0 data-[orientation=horizontal]:my-1 data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-4" />
  );
}
