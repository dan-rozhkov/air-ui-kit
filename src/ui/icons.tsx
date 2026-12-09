import type { SVGProps } from "react";

// 16px icons drawn after the Int UI (expui) set: 1px strokes, round caps.
type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const CheckIcon = (p: IconProps) => (
  <Icon strokeWidth="1.6" {...p}>
    <path d="M4 8.5 6.8 11 12 5" />
  </Icon>
);
export const MinusIcon = (p: IconProps) => (
  <Icon strokeWidth="1.6" {...p}>
    <path d="M4.5 8h7" />
  </Icon>
);
export const ChevronDownIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
  </Icon>
);
export const ChevronRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6.5 4.5 3.5 3.5-3.5 3.5" />
  </Icon>
);
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </Icon>
);
export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </Icon>
);
export const SettingsIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.51 3.12 6.97 1.48 9.03 1.48 9.49 3.12 10.39 3.50 11.88 2.66 13.34 4.12 12.50 5.61 12.88 6.51 14.52 6.97 14.52 9.03 12.88 9.49 12.50 10.39 13.34 11.88 11.88 13.34 10.39 12.50 9.49 12.88 9.03 14.52 6.97 14.52 6.51 12.88 5.61 12.50 4.12 13.34 2.66 11.88 3.50 10.39 3.12 9.49 1.48 9.03 1.48 6.97 3.12 6.51 3.50 5.61 2.66 4.12 4.12 2.66 5.61 3.50z" />
    <circle cx="8" cy="8" r="2" />
  </Icon>
);
export const PlayIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 3.5v9l7-4.5z" />
  </Icon>
);
export const MoreIcon = (p: IconProps) => (
  <Icon fill="currentColor" stroke="none" {...p}>
    <circle cx="8" cy="3.5" r="1.1" />
    <circle cx="8" cy="8" r="1.1" />
    <circle cx="8" cy="12.5" r="1.1" />
  </Icon>
);
export const SunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1.5v1.5m0 10v1.5M1.5 8H3m10 0h1.5M3.4 3.4l1 1m7.2 7.2 1 1m0-9.2-1 1m-7.2 7.2-1 1" />
  </Icon>
);
export const MoonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z" />
  </Icon>
);
export const FolderIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 4.5a1 1 0 0 1 1-1h3.6l1.4 1.5h6a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" />
  </Icon>
);
export const FileIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 2.5a1 1 0 0 1 1-1h4.8l3.2 3.2v8.8a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z" />
    <path d="M9 1.5V5h3.5" />
  </Icon>
);
export const BranchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="4.5" cy="3.5" r="1.5" />
    <circle cx="4.5" cy="12.5" r="1.5" />
    <circle cx="11.5" cy="5.5" r="1.5" />
    <path d="M4.5 5v6M11.5 7c0 2.5-2 3-5.5 3.8" />
  </Icon>
);
/** A repository: a closed book. */
export const RepoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 12.5v-9A1.5 1.5 0 0 1 5 2h7.5v9H5a1.5 1.5 0 0 0-1.5 1.5Zm0 0A1.5 1.5 0 0 0 5 14h7.5M6 5h4" />
  </Icon>
);
export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 3.5v9M3.5 8h9" />
  </Icon>
);
export const ArrowUpIcon = (p: IconProps) => (
  <Icon strokeWidth="1.6" {...p}>
    <path d="M8 13V3.5M4 7.5l4-4 4 4" />
  </Icon>
);
export const StopIcon = (p: IconProps) => (
  <Icon fill="currentColor" stroke="none" {...p}>
    <rect x="4" y="4" width="8" height="8" rx="1.5" />
  </Icon>
);
export const TerminalIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
    <path d="m4.5 6.5 2 1.5-2 1.5M8.5 10h3" />
  </Icon>
);
export const SidebarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
    <path d="M6 2.5v11" />
  </Icon>
);
export const SparkleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 2.5c.4 3.4 2.1 5.1 5.5 5.5-3.4.4-5.1 2.1-5.5 5.5-.4-3.4-2.1-5.1-5.5-5.5 3.4-.4 5.1-2.1 5.5-5.5z" />
  </Icon>
);
export const RefreshIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" />
  </Icon>
);
export const PencilIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10.5 2.5 13.5 5.5 6 13H3v-3z" />
    <path d="m9 4 3 3" />
  </Icon>
);
export const CommitIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="2.5" />
    <path d="M1.5 8h4M10.5 8h4" />
  </Icon>
);
export const ExclamationIcon = (p: IconProps) => (
  <Icon strokeWidth="1.6" {...p}>
    <path d="M8 4v5" />
    <circle cx="8" cy="11.75" r=".4" fill="currentColor" />
  </Icon>
);
export const CopyIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 3.5v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" />
  </Icon>
);
export const EyeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="2" />
  </Icon>
);
export const EyeOffIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.2 3.8A6.5 6.5 0 0 1 8 3.5c4 0 6.5 4.5 6.5 4.5a11 11 0 0 1-1.7 2.2M4.2 4.9C2.5 6.1 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.3 2.7-.7" />
    <path d="M6.6 6.6a2 2 0 0 0 2.8 2.8M2 2l12 12" />
  </Icon>
);
export const InfoIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 7.5v3.5" />
    <circle cx="8" cy="5.25" r=".4" fill="currentColor" />
  </Icon>
);
export const WarningIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7.1 2.5a1 1 0 0 1 1.8 0l5.5 10a1 1 0 0 1-.9 1.5H2.5a1 1 0 0 1-.9-1.5z" />
    <path d="M8 6.5v3" />
    <circle cx="8" cy="11.5" r=".4" fill="currentColor" />
  </Icon>
);
export const ErrorIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 4.75v4" />
    <circle cx="8" cy="11" r=".4" fill="currentColor" />
  </Icon>
);
export const ChevronLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9.5 4.5-3.5 3.5 3.5 3.5" />
  </Icon>
);
export const ChevronUpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m4.5 9.5 3.5-3.5 3.5 3.5" />
  </Icon>
);
export const ArrowUpRightIcon = (p: IconProps) => (
  <Icon strokeWidth="1.4" {...p}>
    <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />
  </Icon>
);
export const ArrowDownIcon = (p: IconProps) => (
  <Icon strokeWidth="1.6" {...p}>
    <path d="M8 3v9.5M4 8.5l4 4 4-4" />
  </Icon>
);
export const CommentIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 3.5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7l-3 2.5v-2.5h-.5a1 1 0 0 1-1-1z" />
  </Icon>
);
export const ShieldIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 1.5 13.5 3.5v4c0 3.3-2.3 5.9-5.5 7-3.2-1.1-5.5-3.7-5.5-7v-4z" />
  </Icon>
);
export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 4.5h11M6.5 4.5v-2h3v2M4 4.5l.7 9a1 1 0 0 0 1 1h4.6a1 1 0 0 0 1-1l.7-9" />
  </Icon>
);
export const LockIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="7" width="10" height="7" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </Icon>
);
export const InboxIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M1.5 9 3.4 3.9a1 1 0 0 1 .9-.6h7.4a1 1 0 0 1 .9.6L14.5 9v3.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z" />
    <path d="M1.5 9h3.5l1 1.5h4l1-1.5h3.5" />
  </Icon>
);
export const FilterIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 3h12l-4.5 5.5V13l-3-1.5v-3z" />
  </Icon>
);
export const SlidersIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 4.5h7M12.5 4.5H14M2 11.5h1.5M7 11.5h7" />
    <circle cx="10.75" cy="4.5" r="1.75" />
    <circle cx="5.25" cy="11.5" r="1.75" />
  </Icon>
);
export const MonitorIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="2.5" width="13" height="8.5" rx="1" />
    <path d="M5.5 14h5M8 11v3" />
  </Icon>
);
export const ClockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.5V8l2.5 1.5" />
  </Icon>
);
export const PullRequestIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="4" cy="3.5" r="1.5" />
    <circle cx="4" cy="12.5" r="1.5" />
    <circle cx="12" cy="12.5" r="1.5" />
    <path d="M4 5v6M12 11V6a1.5 1.5 0 0 0-1.5-1.5H8M9.5 3 8 4.5 9.5 6" />
  </Icon>
);
export const BuildingIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 14V6.5l4-2.5v2.5l4-2.5v2.5l3-1.5V14z" />
    <path d="M1.5 14h13M5 11h1M9 11h1" />
  </Icon>
);
export const UserPlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="6.5" cy="5" r="2.5" />
    <path d="M1.5 13.5c0-2.5 2.2-4 5-4 1 0 1.9.2 2.6.6M12.5 9.5v4M10.5 11.5h4" />
  </Icon>
);
export const FlaskIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 1.5h4M6.5 1.5v4.5L2.8 12.6a1 1 0 0 0 .9 1.4h8.6a1 1 0 0 0 .9-1.4L9.5 6V1.5" />
    <path d="M4.5 10h7" />
  </Icon>
);
export const LayersIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="2" width="8" height="8" rx="1" />
    <path d="M6 12.5v.5a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-.5" />
  </Icon>
);
export const SnoozeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.6 6.5A5.5 5.5 0 1 1 3 10.5M2.5 3.5v3h3" />
    <path d="M8 5v3l2 1.5" />
  </Icon>
);
export const PuzzleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 5.5h3a1.5 1.5 0 1 1 3 0h3v3a1.5 1.5 0 1 1 0 3v2.5h-9z" />
  </Icon>
);
export const BulbIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 12.5h4M6.5 14.5h3M5.5 10.5c-1.2-.9-2-2.2-2-3.7a4.5 4.5 0 0 1 9 0c0 1.5-.8 2.8-2 3.7z" />
  </Icon>
);
export const ReturnIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12.5 4v3.5a1.5 1.5 0 0 1-1.5 1.5H4M6.5 6.5 4 9l2.5 2.5" />
  </Icon>
);
export const DocumentIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 2.5a1 1 0 0 1 1-1h4.8l3.2 3.2v8.8a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z" />
    <path d="M6 8h4M6 10.5h4M6 5.5h1.5" />
  </Icon>
);
export const ChecklistIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m1.75 4 1.25 1.25L5.25 3M1.75 10.5l1.25 1.25 2.25-2.25M7.5 4.5h7M7.5 11h7" />
  </Icon>
);
export const BarChartIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 13.5v-5M8 13.5v-11M12.5 13.5v-7" />
  </Icon>
);
export const CloudIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12.5a3 3 0 0 1-.4-6A4 4 0 0 1 11.8 6a3.25 3.25 0 0 1-.3 6.5z" />
  </Icon>
);
export const BellIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1H3z" />
    <path d="M6.5 14h3" />
  </Icon>
);
/** Changes: two arrows that pass each other, like the Int UI diff icon. */
export const DiffIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 5H5.5M8 2.5 5.5 5 8 7.5M2 11h8.5M8 8.5l2.5 2.5L8 13.5" />
  </Icon>
);
/** Tool pane on the right side of a window. */
export const PanelRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
    <path d="M10 2.5v11" />
  </Icon>
);
export const TagIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 2.5a.5.5 0 0 1 .5-.5h4.8l6.5 6.5-5.3 5.3L2 7.3z" />
    <circle cx="5" cy="5" r="1" />
  </Icon>
);
/** List view: three rows with a bullet each. */
export const ListIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 4h8M6 8h8M6 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5" />
  </Icon>
);
/** Board view: three columns of cards. */
export const BoardIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="2.5" width="3.5" height="8" rx="1" />
    <rect x="6.25" y="2.5" width="3.5" height="11" rx="1" />
    <rect x="11" y="2.5" width="3.5" height="5.5" rx="1" />
  </Icon>
);
/** Timeline view: bars that start further right row by row. */
export const GanttIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 3.5h5M5 8h6M8.5 12.5h5" strokeWidth="2" />
  </Icon>
);
/** A calendar page. */
export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="3" width="12" height="11" rx="1.5" />
    <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
  </Icon>
);
/** An arrow down onto a tray: download a file, like a CSV. */
export const DownloadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11" />
  </Icon>
);
/** An envelope, for an email. */
export const MailIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="3" width="13" height="10" rx="1.5" />
    <path d="m2 4 6 5 6-5" />
  </Icon>
);
/** An arrow pointing right: one thing leads to the next. */
export const ArrowRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </Icon>
);
/** One line that splits in two: a step that picks one of several outcomes. */
export const SplitIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 14V9.5M8 9.5 4 5.5V2.5M8 9.5l4-4V2.5" />
    <path d="M2.5 4 4 2.5 5.5 4M10.5 4 12 2.5 13.5 4" />
  </Icon>
);
/** Two arrows chasing each other: work that runs again and again. */
export const RepeatIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 7.5v-1a2 2 0 0 1 2-2h9M11 2l2.5 2.5L11 7" />
    <path d="M13.5 8.5v1a2 2 0 0 1-2 2h-9M5 14l-2.5-2.5L5 9" />
  </Icon>
);
/** A lightning bolt: the event that starts a routine. */
export const BoltIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />
  </Icon>
);
/** An open issue: a ring with a dot. */
export const IssueIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="8" r="1" fill="currentColor" />
  </Icon>
);
/** A channel: the hash sign. */
export const HashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6.5 2 5 14M11 2 9.5 14M2.5 5.5h11M2 10.5h11" />
  </Icon>
);
/** Two chevrons pointing apart: expand every branch of a tree. */
export const ExpandAllIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 6l3-3 3 3M5 10l3 3 3-3" />
  </Icon>
);
/** Two chevrons pointing together: collapse every branch of a tree. */
export const CollapseAllIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 3l3 3 3-3M5 13l3-3 3 3" />
  </Icon>
);
/** Air's chatMode bubble: a note left on a line of code. */
export const NoteIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 4a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 13.5 4v6a1.5 1.5 0 0 1-1.5 1.5H6L3.5 13.5v-2H4A1.5 1.5 0 0 1 2.5 10z" />
  </Icon>
);
/** Two panes side by side: the side-by-side diff viewer. */
export const SideBySideIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
    <path d="M8 2.5v11" />
  </Icon>
);
/** One pane: the unified diff viewer. */
export const UnifiedIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
  </Icon>
);
export const ArrowLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 8H3M7 4 3 8l4 4" />
  </Icon>
);
/** Two arrows pointing out to the corners: widen a side panel to the whole window. */
export const MaximizeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
  </Icon>
);
/** Two arrows pointing in from the corners: bring a widened side panel back. */
export const MinimizeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 6.5H9.5V3M9.5 6.5l4-4M3 9.5h3.5V13M6.5 9.5l-4 4" />
  </Icon>
);
/** A picture: a screenshot or another captured image. */
export const ImageIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2" y="3" width="12" height="10" rx="1.5" />
    <circle cx="5.75" cy="6.25" r="1" />
    <path d="m2.5 11.5 3.5-3 2.5 2 2-1.5 3 2.5" />
  </Icon>
);
/** A recording: a camera with its lens to the right. */
export const VideoIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="1.5" y="4" width="9" height="8" rx="1.5" />
    <path d="m10.5 7 4-2.25v6.5l-4-2.25" />
  </Icon>
);
/** A merged pull request: a branch joined back into its base. */
export const MergeIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="4" cy="3.5" r="1.5" />
    <circle cx="4" cy="12.5" r="1.5" />
    <circle cx="12" cy="8.5" r="1.5" />
    <path d="M4 5v6M4.5 5c.5 2 2.5 3.5 6 3.5" />
  </Icon>
);
/** A fix made by hand or by an agent: a wrench. */
export const WrenchIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.6 2.1a3.5 3.5 0 0 0-3.9 4.8L2.2 10.4a1.3 1.3 0 0 0 1.84 1.84L7.5 8.78a3.5 3.5 0 0 0 4.8-3.9L10.4 6.8 9 6.6 8.8 5.2Z" />
  </Icon>
);
/** A book opened flat: a guide to read. */
export const BookIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8 4.5C6.5 3.4 4.5 3 2 3v9.5c2.5 0 4.5.4 6 1.5 1.5-1.1 3.5-1.5 6-1.5V3c-2.5 0-4.5.4-6 1.5ZM8 4.5V14" />
  </Icon>
);
