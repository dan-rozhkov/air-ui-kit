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
import { CheckIcon } from "./icons";

export function Timeline({
  className,
  ...props
}: {
  "aria-label": string;
  children: ReactNode;
  className?: string;
}) {
  return <SdkTimeline className={cn("grid outline-none", className)} {...props} />;
}

type TimelineItemProps = {
  title: ReactNode;
  /** Shown on the right, like "12 s" or "14:02". */
  time?: ReactNode;
  dateTime?: string;
  status?: TimelineStatus;
  children?: ReactNode;
  value?: string;
};

// Agent step: 16px marker, done steps get a green check, the running step a
// spinning accent ring, the ones still to come a grey ring. A line joins them.
export function TimelineItem({
  title,
  time,
  dateTime,
  status,
  children,
  value,
}: TimelineItemProps) {
  return (
    <SdkTimelineItem
      value={value}
      status={status}
      className="group/step relative grid grid-cols-[16px_1fr_auto] gap-x-2 rounded-sm pb-3 outline-none last:pb-0 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <TimelineMarker
        className={cn(
          "col-start-1 row-start-1 mt-0.5 grid size-4 place-items-center rounded-full border",
          "data-complete:border-success data-complete:bg-success data-complete:text-bg",
          "data-current:animate-spin data-current:border-2 data-current:border-accent data-current:border-t-transparent motion-reduce:data-current:animate-none",
          "data-upcoming:border-checkbox-border",
          "not-data-complete:not-data-current:not-data-upcoming:size-2 not-data-complete:not-data-current:not-data-upcoming:m-1 not-data-complete:not-data-current:not-data-upcoming:border-muted",
        )}
      >
        {status === "complete" ? <CheckIcon className="size-3" strokeWidth="2.4" /> : null}
      </TimelineMarker>
      <TimelineConnector className="absolute top-5.5 bottom-0.5 left-[7.5px] w-px bg-separator group-data-last/step:hidden data-complete:bg-success/50" />
      <TimelineTitle className="col-start-2 row-start-1 min-w-0 truncate leading-5 data-upcoming:text-muted">
        {title}
      </TimelineTitle>
      {time ? (
        <TimelineTime
          dateTime={dateTime}
          className="col-start-3 row-start-1 text-xs leading-5 text-muted tabular-nums"
        >
          {time}
        </TimelineTime>
      ) : null}
      {children ? (
        <TimelineDescription className="col-span-2 col-start-2 text-xs text-muted">
          {children}
        </TimelineDescription>
      ) : null}
    </SdkTimelineItem>
  );
}
