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

/** Dialog tabs: text tabs on a hairline, 2px accent underline on the selected one. */
export function TabsList({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof SdkTabsList>, "className" | "children"> & {
  className?: string;
  children: ReactNode;
}) {
  return (
    <SdkTabsList
      className={cn("relative flex h-8 items-stretch gap-1 border-b border-separator", className)}
      {...props}
    >
      {children}
      <TabsIndicator className="absolute bottom-[-1px] left-(--active-tab-left) h-0.5 w-(--active-tab-width) rounded-full bg-accent transition-[left,width] duration-150 motion-reduce:transition-none" />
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
        focusRing,
        "focus-visible:-outline-offset-2",
        className,
      )}
      {...props}
    />
  );
}
