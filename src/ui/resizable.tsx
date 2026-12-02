import {
  Resizable as SdkResizable,
  ResizableHandle as SdkResizableHandle,
  ResizablePanel,
} from "@ui-sdk/react/resizable";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export { ResizablePanel };

export function Resizable({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkResizable>, "className"> & { className?: string }) {
  return <SdkResizable className={cn("size-full", className)} {...props} />;
}

// Splitter: a 1px separator line. The hit area reaches past it; the line turns
// blue while it is hovered, dragged or focused.
export function ResizableHandle(
  props: Omit<ComponentProps<typeof SdkResizableHandle>, "className">,
) {
  return (
    <SdkResizableHandle
      className={cn(
        "relative shrink-0 bg-separator outline-none transition-colors duration-100",
        "data-[orientation=horizontal]:w-px data-[orientation=vertical]:h-px",
        "data-hovering:bg-accent data-dragging:bg-accent focus-visible:bg-focus",
      )}
      {...props}
    />
  );
}
