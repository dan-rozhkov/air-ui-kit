import { Checkbox as SdkCheckbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import type { ComponentProps, ReactNode } from "react";
import { cn, focusRing } from "./cn";
import { CheckIcon, MinusIcon } from "./icons";

type CheckboxProps = Omit<ComponentProps<typeof SdkCheckbox>, "className" | "children"> & {
  children?: ReactNode;
  className?: string;
};

export function Checkbox({ children, className, ...props }: CheckboxProps) {
  const box = (
    <SdkCheckbox
      className={cn(
        "group relative grid size-4 shrink-0 place-items-center rounded-sm border border-border bg-surface",
        "data-checked:border-focus data-checked:bg-focus data-indeterminate:border-focus data-indeterminate:bg-focus",
        "data-disabled:opacity-40",
        // The press area is 24px, the drawing stays 16px.
        "after:absolute after:-inset-[5px]",
        focusRing,
      )}
      {...props}
    >
      <CheckboxIndicator className="text-on-accent">
        <CheckIcon className="size-3.5 group-data-indeterminate:hidden" />
        <MinusIcon className="hidden size-3.5 group-data-indeterminate:block" />
      </CheckboxIndicator>
    </SdkCheckbox>
  );
  if (!children) return box;
  return (
    <label
      className={cn(
        "inline-flex items-center gap-2 text-sm has-data-disabled:text-disabled",
        className,
      )}
    >
      {box}
      {children}
    </label>
  );
}
