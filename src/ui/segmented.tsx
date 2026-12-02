import {
  SegmentedControl as SdkSegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { ReactNode } from "react";
import { cn } from "./cn";

type SegmentedProps = {
  "aria-label": string;
  options: { value: string; label: ReactNode; disabled?: boolean }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
};

// Int UI SegmentedButton: a bordered strip, the chosen part raised with its own border.
export function SegmentedControl({ options, onValueChange, className, ...props }: SegmentedProps) {
  return (
    <SdkSegmentedControl
      onValueChange={(value) => {
        if (value !== null) onValueChange?.(String(value));
      }}
      className={cn(
        "relative inline-flex h-control w-fit items-stretch rounded-md border border-border p-0.5",
        className,
      )}
      {...props}
    >
      <SegmentedControlIndicator
        className={cn(
          "absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width)",
          "rounded-sm border border-checkbox-border bg-hover not-data-visible:hidden",
          "transition-[left,width] duration-150 motion-reduce:transition-none",
        )}
      />
      {options.map((option) => (
        <SegmentedControlItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            "relative z-10 inline-flex items-center gap-1.5 rounded-sm px-3 text-sm text-muted outline-none select-none",
            "hover:text-fg data-checked:text-fg data-disabled:text-disabled",
            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus",
          )}
        >
          {option.label}
        </SegmentedControlItem>
      ))}
    </SdkSegmentedControl>
  );
}
