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
        "group grid size-4 shrink-0 place-items-center rounded-sm border border-checkbox-border bg-surface",
        "data-checked:border-accent data-checked:bg-accent data-indeterminate:border-accent data-indeterminate:bg-accent",
        "data-disabled:opacity-40",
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
