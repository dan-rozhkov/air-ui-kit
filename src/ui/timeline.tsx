import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import {
  Timeline as SdkTimeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem as SdkTimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  type TimelineStatus,
} from "@ui-sdk/react/timeline";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { CheckIcon, ChevronRightIcon, ExclamationIcon } from "./icons";

export function Timeline({
  className,
  ...props
}: {
  "aria-label": string;
  children: ReactNode;
  className?: string;
}) {
  return <SdkTimeline className={cn("grid gap-3 outline-none", className)} {...props} />;
}

/** Where a step stands. "failed" is a finished step that went wrong. */
export type StepStatus = TimelineStatus | "failed";

type TimelineItemProps = {
  title: ReactNode;
  /** Shown on the right, like "12 s" or "14:02". */
  time?: ReactNode;
  dateTime?: string;
  status?: StepStatus;
  /** What kind of step: read, edit, run, commit. A 16px icon before the title. */
  icon?: ReactNode;
  /** Tool output, hidden under a "Show output" toggle. */
  details?: ReactNode;
  /** The toggle's label, "Show output" by default. */
  detailsLabel?: string;
  children?: ReactNode;
  value?: string;
};

const marker: Record<StepStatus | "none", string> = {
  complete: "mt-0.5 size-4 border-success bg-success text-bg",
  failed: "mt-0.5 size-4 border-error bg-error text-bg",
  // 12px with a 1.5px ring: a full 16px ring reads larger than the filled markers.
  current:
    "mx-0.5 mt-1 size-3 animate-spin border-[1.5px] border-fg border-t-transparent motion-reduce:animate-none motion-reduce:border-t-fg/40",
  upcoming: "mt-0.5 size-4 border-checkbox-border",
  // 8px dot, centred on the 20px title line like the 16px markers.
  none: "mx-1 mt-1.5 size-2 border-muted",
};

const connector: Record<StepStatus | "none", string> = {
  complete: "bg-success/50",
  failed: "bg-error/50",
  current: "bg-separator",
  upcoming: "bg-separator",
  none: "bg-separator",
};

// Agent step: 16px marker, done steps get a green check, a failed one a red
// mark, the running step a spinning ring in the text colour, the ones still to come a grey
// ring. A line joins them through the gap to the next step.
export function TimelineItem({
  title,
  time,
  dateTime,
  status,
  icon,
  details,
  detailsLabel = "Show output",
  children,
  value,
}: TimelineItemProps) {
  const state = status ?? "none";
  return (
    <SdkTimelineItem
      value={value}
      // The SDK knows complete, current and upcoming: a failed step is a finished one.
      status={status === "failed" ? "complete" : status}
      data-failed={status === "failed" ? "" : undefined}
      className="group/step relative grid grid-cols-[16px_minmax(0,1fr)_auto] gap-x-2 rounded-sm outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <TimelineMarker
        className={cn(
          "col-start-1 row-start-1 grid place-items-center rounded-full border",
          marker[state],
        )}
      >
        {status === "complete" ? <CheckIcon className="size-3" strokeWidth="2.4" /> : null}
        {status === "failed" ? <ExclamationIcon className="size-3" strokeWidth="2.4" /> : null}
      </TimelineMarker>
      {/* From under the marker down through the gap, stopping just above the next one. */}
      <TimelineConnector
        className={cn(
          "absolute top-5.5 -bottom-2.5 left-[7.5px] w-px group-data-last/step:hidden",
          connector[state],
        )}
      />
      <TimelineTitle
        className={cn(
          "col-start-2 row-start-1 flex min-w-0 items-center gap-1.5 leading-5",
          status === "upcoming" && "text-muted",
        )}
      >
        {icon ? <span className="flex shrink-0 text-muted">{icon}</span> : null}
        <span className="truncate">{title}</span>
      </TimelineTitle>
      {time ? (
        <TimelineTime
          dateTime={dateTime}
          className="col-start-3 row-start-1 pl-3 text-right text-xs leading-5 text-muted tabular-nums"
        >
          {time}
        </TimelineTime>
      ) : null}
      {children ? (
        <TimelineDescription className="col-span-2 col-start-2 text-xs text-muted">
          {children}
        </TimelineDescription>
      ) : null}
      {details ? (
        <Collapsible className="col-span-2 col-start-2 grid justify-items-start gap-1">
          <CollapsibleTrigger className="group/toggle -ml-1 flex h-row items-center gap-0.5 rounded-sm pr-1.5 text-xs text-muted outline-none hover:bg-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-focus">
            <ChevronRightIcon className="transition-transform duration-100 group-data-open/toggle:rotate-90 motion-reduce:transition-none" />
            {detailsLabel}
          </CollapsibleTrigger>
          <CollapsiblePanel className="w-full">
            <pre className="max-h-48 overflow-auto rounded-md border border-separator bg-bg p-2.5 font-mono text-xs whitespace-pre">
              {details}
            </pre>
          </CollapsiblePanel>
        </Collapsible>
      ) : null}
    </SdkTimelineItem>
  );
}
