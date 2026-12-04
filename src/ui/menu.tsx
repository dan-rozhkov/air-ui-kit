import {
  MenuCheckboxItem as SdkMenuCheckboxItem,
  MenuItemIndicator,
  Menu as SdkMenu,
  MenuContent as SdkMenuContent,
  MenuItem as SdkMenuItem,
  MenuSeparator as SdkMenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { CheckIcon } from "./icons";
import { popupContent, popupItem } from "./popup";

export { MenuTrigger };
export const Menu = SdkMenu;

export function MenuContent({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkMenuContent>, "className"> & { className?: string }) {
  return (
    <SdkMenuContent sideOffset={4} className={cn(popupContent, "min-w-48", className)} {...props} />
  );
}

type MenuItemProps = Omit<ComponentProps<typeof SdkMenuItem>, "className" | "children"> & {
  icon?: ReactNode;
  /** Shows a check at the end, for a menu that picks one of several. */
  selected?: boolean;
  children: ReactNode;
};

export function MenuItem({ icon, selected, children, shortcut, ...props }: MenuItemProps) {
  return (
    <SdkMenuItem
      shortcut={shortcut}
      // The SDK renders the shortcut hint itself, after the children.
      className={cn(
        popupItem,
        "[&>[data-slot=menu-shortcut]]:ml-6 [&>[data-slot=menu-shortcut]]:shrink-0 [&>[data-slot=menu-shortcut]]:text-xs [&>[data-slot=menu-shortcut]]:text-muted data-disabled:[&>[data-slot=menu-shortcut]]:text-disabled",
      )}
      {...props}
    >
      {/* Pass icon={null} to keep the column empty but aligned; leave it out to drop it. */}
      {icon === undefined ? null : (
        <span className="flex w-4 justify-center text-muted">{icon}</span>
      )}
      <span className="flex-1 truncate">{children}</span>
      {selected ? <CheckIcon className="text-fg" /> : null}
    </SdkMenuItem>
  );
}

type MenuCheckboxItemProps = Omit<
  ComponentProps<typeof SdkMenuCheckboxItem>,
  "className" | "children"
> & { children: ReactNode };

/** A setting that turns on and off, like Show dependencies. The check sits in the icon column. */
export function MenuCheckboxItem({ children, ...props }: MenuCheckboxItemProps) {
  return (
    <SdkMenuCheckboxItem className={popupItem} {...props}>
      <MenuItemIndicator keepMounted className="flex w-4 justify-center data-unchecked:invisible">
        <CheckIcon />
      </MenuItemIndicator>
      <span className="flex-1 truncate">{children}</span>
    </SdkMenuCheckboxItem>
  );
}

export function MenuSeparator() {
  return <SdkMenuSeparator className="mx-2 my-1 h-px bg-separator" />;
}
