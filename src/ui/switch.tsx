import { Switch as SdkSwitch, SwitchThumb } from "@ui-sdk/react/switch";
import type { ComponentProps, ReactNode } from "react";
import { cn, focusRing } from "./cn";

type SwitchProps = Omit<ComponentProps<typeof SdkSwitch>, "className" | "children"> & {
  children?: ReactNode;
  /** Muted text under the label. */
  description?: ReactNode;
  className?: string;
};

// Int UI toggle: 28×16 track, grey off, accent on, white 12px thumb.
export function Switch({ children, description, className, ...props }: SwitchProps) {
  const control = (
    <SdkSwitch
      className={cn(
        "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full bg-checkbox-border transition-colors duration-150",
        "data-checked:bg-accent data-disabled:opacity-40 motion-reduce:transition-none",
        focusRing,
      )}
      {...props}
    >
      <SwitchThumb className="size-3 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform duration-150 data-checked:translate-x-3.5 motion-reduce:transition-none" />
    </SdkSwitch>
  );
  if (!children) return control;
  return (
    <label
      className={cn("flex items-start gap-2 text-sm has-data-disabled:text-disabled", className)}
    >
      <span className="flex h-lh shrink-0 items-center">{control}</span>
      <span className="grid gap-0.5">
        <span>{children}</span>
        {description ? <span className="text-xs text-muted">{description}</span> : null}
      </span>
    </label>
  );
}
