import {
  Progress as SdkProgress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress";
import type { ReactNode } from "react";
import { cn } from "./cn";

type ProgressProps = {
  label: ReactNode;
  /** null while how far is unknown: the bar runs back and forth. */
  value: number | null;
  max?: number;
  /** passed and failed paint the finished bar green or red, as IntelliJ does. */
  status?: "running" | "passed" | "failed";
  /** The reading as text, like "3 of 5". Defaults to a percentage. */
  valueText?: ReactNode;
  className?: string;
};

// Int UI ProgressBar: 4px track, blue fill, green when passed, red when failed.
export function Progress({
  label,
  value,
  max = 100,
  status = "running",
  valueText,
  className,
}: ProgressProps) {
  const fill =
    status === "passed"
      ? "bg-progress-passed"
      : status === "failed"
        ? "bg-progress-failed"
        : "bg-progress-fill";
  return (
    <SdkProgress value={value} max={max} className={cn("grid w-full gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <ProgressLabel className="truncate">{label}</ProgressLabel>
        <ProgressValue className="shrink-0 text-xs text-muted tabular-nums data-indeterminate:hidden">
          {valueText}
        </ProgressValue>
      </div>
      <ProgressTrack className="relative h-1 w-full overflow-hidden rounded-full bg-progress-track">
        <ProgressIndicator
          className={cn(
            "h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none",
            fill,
            "data-indeterminate:absolute data-indeterminate:inset-y-0 data-indeterminate:w-1/3 data-indeterminate:animate-[progress-slide_1.4s_ease-in-out_infinite]",
            "data-indeterminate:bg-linear-to-r data-indeterminate:from-(--blue-9) data-indeterminate:to-(--blue-5)",
            "motion-reduce:data-indeterminate:w-full motion-reduce:data-indeterminate:animate-none motion-reduce:data-indeterminate:opacity-60",
          )}
        />
      </ProgressTrack>
    </SdkProgress>
  );
}
