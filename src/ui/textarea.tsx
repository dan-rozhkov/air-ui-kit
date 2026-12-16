import { Textarea as SdkTextarea } from "@ui-sdk/react/textarea";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export const textareaBox = cn(
  "block w-full resize-none rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-fg",
  "placeholder:text-placeholder outline-none focus:border-focus focus:outline-solid focus:outline-1 focus:outline-focus",
  "aria-invalid:border-error-border aria-invalid:outline-error-border data-disabled:opacity-40",
);

/** Multi-line field. Grows with its text between 3 and 10 lines. */
export function Textarea({
  className,
  ...props
}: Omit<ComponentProps<typeof SdkTextarea>, "className"> & { className?: string }) {
  return (
    <SdkTextarea
      autoResize
      className={cn(textareaBox, "min-h-15 max-h-45", className)}
      {...props}
    />
  );
}
