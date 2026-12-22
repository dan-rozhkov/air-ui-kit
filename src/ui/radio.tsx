import { Radio, RadioGroup as SdkRadioGroup, RadioIndicator } from "@ui-sdk/react/radio";
import type { ReactNode } from "react";
import { cn, focusRing } from "./cn";

export type RadioOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Shown under the label of a disabled option, like why it's off. */
  disabled?: boolean;
  icon?: ReactNode;
};

type RadioGroupProps = {
  "aria-label"?: string;
  "aria-labelledby"?: string;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Bordered cards instead of a plain list, for a few big choices. */
  variant?: "list" | "cards";
  name?: string;
  className?: string;
};

// Int UI radio: 16px circle, accent fill with a white dot when chosen.
export function RadioGroup({
  options,
  onValueChange,
  variant = "list",
  className,
  ...props
}: RadioGroupProps) {
  const cards = variant === "cards";
  return (
    <SdkRadioGroup
      onValueChange={(value) => onValueChange?.(String(value))}
      className={cn(cards ? "grid gap-2 sm:grid-cols-2" : "grid gap-2.5", className)}
      {...props}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex items-start gap-2 text-sm has-data-disabled:text-disabled",
            cards &&
              "rounded-md border border-border p-3 has-data-checked:border-focus has-data-checked:bg-accent/8 has-data-disabled:bg-transparent",
          )}
        >
          {/* h-lh: a box one text line tall, so the circle centres on the label's first line. */}
          <span className="flex h-lh shrink-0 items-center">
            <Radio
              value={option.value}
              disabled={option.disabled}
              className={cn(
                "relative grid size-4 shrink-0 place-items-center rounded-full border border-border bg-surface",
                "data-checked:border-focus data-checked:bg-focus data-disabled:opacity-40",
                // The press area is 24px, the drawing stays 16px.
                "after:absolute after:-inset-[5px]",
                focusRing,
              )}
            >
              <RadioIndicator className="size-1.5 rounded-full bg-white" />
            </Radio>
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className="flex items-center gap-1.5">
              {option.icon ? <span className="flex text-muted">{option.icon}</span> : null}
              {option.label}
            </span>
            {option.description ? (
              <span className="text-xs text-muted">{option.description}</span>
            ) : null}
          </span>
        </label>
      ))}
    </SdkRadioGroup>
  );
}
