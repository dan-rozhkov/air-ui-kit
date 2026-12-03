import {
  Tabs as SdkTabs,
  TabsIndicator,
  TabsList as SdkTabsList,
  TabsPanel,
  TabsTab as SdkTabsTab,
} from "@ui-sdk/react/tabs";
import type { ComponentProps, ReactNode } from "react";
import { cn, focusRing } from "./cn";

export const Tabs = SdkTabs;
export { TabsPanel };

/**
 * line: dialog tabs, text on a hairline with a 2px accent underline on the selected one.
 * pill: panel tabs, a bordered strip with the selected tab raised, like SegmentedButton.
 */
export type TabsVariant = "line" | "pill";

export function TabsList({
  variant = "line",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof SdkTabsList>, "className" | "children"> & {
  variant?: TabsVariant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <SdkTabsList
      data-variant={variant}
      className={cn(
        "group/tabs relative flex items-stretch",
        variant === "line" && "h-8 gap-1 border-b border-separator",
        variant === "pill" && "h-control w-fit rounded-md border border-border p-0.5",
        className,
      )}
      {...props}
    >
      {variant === "pill" ? (
        <TabsIndicator className="absolute top-(--active-tab-top) left-(--active-tab-left) h-(--active-tab-height) w-(--active-tab-width) rounded-sm border border-checkbox-border bg-hover not-data-visible:hidden data-[activation-direction=none]:transition-none transition-[left,width] duration-150 motion-reduce:transition-none" />
      ) : null}
      {children}
      {variant === "line" ? (
        <TabsIndicator className="absolute bottom-[-1px] left-(--active-tab-left) h-0.5 w-(--active-tab-width) rounded-full bg-accent transition-[left,width] duration-150 motion-reduce:transition-none" />
      ) : null}
    </SdkTabsList>
  );
}

export function TabsTab({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkTabsTab>, "className"> & { className?: string }) {
  return (
    <SdkTabsTab
      className={cn(
        "flex items-center rounded-sm px-2.5 text-sm text-fg hover:bg-hover data-disabled:text-disabled data-disabled:hover:bg-transparent",
        // Pill tabs: muted until selected, the raised indicator does the hover's job.
        "group-data-[variant=pill]/tabs:relative group-data-[variant=pill]/tabs:z-10 group-data-[variant=pill]/tabs:px-3 group-data-[variant=pill]/tabs:text-muted group-data-[variant=pill]/tabs:hover:bg-transparent group-data-[variant=pill]/tabs:hover:text-fg group-data-[variant=pill]/tabs:data-selected:text-fg",
        focusRing,
        "focus-visible:-outline-offset-2",
        className,
      )}
      {...props}
    />
  );
}
