import {
  Meter as SdkMeter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ui-sdk/react/meter";
import type { ReactNode } from "react";
import { cn } from "./cn";

type MeterProps = {
  label: ReactNode;
  value: number;
  max?: number;
  /** The reading as text, like "7,450 of 10,000". Defaults to a percentage. */
  valueText?: ReactNode;
  className?: string;
};

// A 4px bar: blue while there's room, orange past 75%, red past 90%.
export function Meter({ label, value, max = 100, valueText, className }: MeterProps) {
  const share = value / max;
  const tone = share >= 0.9 ? "bg-error" : share >= 0.75 ? "bg-warning" : "bg-accent";
  return (
    <SdkMeter value={value} max={max} className={cn("grid w-full gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <MeterLabel>{label}</MeterLabel>
        <MeterValue className="text-xs text-muted tabular-nums">{valueText}</MeterValue>
      </div>
      <MeterTrack className="h-1 w-full overflow-hidden rounded-full bg-progress-track">
        <MeterIndicator
          className={cn("h-full rounded-full transition-[width] duration-300", tone)}
        />
      </MeterTrack>
    </SdkMeter>
  );
}
