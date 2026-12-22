import type { ReactNode } from "react";
import { cn } from "./cn";
import { CheckIcon, CloseIcon, ErrorIcon, InfoIcon, WarningIcon } from "./icons";

const tones = {
  info: {
    box: "bg-banner-info-bg border-banner-info-border",
    icon: <InfoIcon className="text-link" />,
  },
  success: {
    box: "bg-banner-info-bg border-banner-info-border",
    icon: <CheckIcon className="text-success" />,
  },
  warning: {
    box: "bg-banner-warning-bg border-banner-warning-border",
    icon: <WarningIcon className="text-warning" />,
  },
  error: {
    box: "bg-banner-error-bg border-banner-error-border",
    icon: <ErrorIcon className="text-error" />,
  },
};

type BannerProps = {
  tone?: keyof typeof tones;
  title?: ReactNode;
  children?: ReactNode;
  /** Buttons or links after the text, like Resume. */
  actions?: ReactNode;
  /** Shows a close button. */
  onClose?: () => void;
  className?: string;
};

// Int UI InlineBanner (Notification.ToolWindow colours): a tinted strip with an
// icon, one or two lines of text and actions. Errors are announced as alerts.
export function Banner({
  tone = "info",
  title,
  children,
  actions,
  onClose,
  className,
}: BannerProps) {
  const t = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-md border py-2.5 pr-2.5 pl-3 text-sm text-banner-fg",
        t.box,
        className,
      )}
    >
      <span className="mt-0.5 flex h-lh shrink-0 items-center">{t.icon}</span>
      <div className="grid min-w-0 flex-1 gap-0.5 py-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {actions ? (
        <div className="mt-0.5 flex h-lh shrink-0 items-center gap-3">{actions}</div>
      ) : null}
      {onClose ? (
        <span className="mt-0.5 flex h-lh shrink-0 items-center">
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-6 shrink-0 place-items-center rounded-sm text-muted outline-none hover:bg-hover hover:text-fg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus"
          >
            <CloseIcon />
          </button>
        </span>
      ) : null}
    </div>
  );
}

/** A link-style action for a banner or toast. */
export function BannerAction(props: { children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="h-6 shrink-0 rounded-sm text-sm text-link outline-none hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus"
    >
      {props.children}
    </button>
  );
}
