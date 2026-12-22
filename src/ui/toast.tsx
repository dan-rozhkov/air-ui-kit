import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
} from "@ui-sdk/react/toast";
import { cn } from "./cn";
import { CheckIcon, CloseIcon, ErrorIcon, InfoIcon, WarningIcon } from "./icons";

/** The app's notification queue: toast("…"), toast.success, .error, .loading, .promise. */
export const toast = createToaster();

// Int UI Notification balloon, bottom right: Notification.background card with a
// type icon, title, description and a link-style action. Stacks with a peek.
export function Toaster() {
  return (
    <ToastRegion
      toaster={toast}
      side="bottom"
      align="end"
      className="fixed right-4 bottom-4 z-50 h-(--toast-front-height) w-[min(22.5rem,calc(100vw-2rem))] data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*8px)]"
    >
      {() => (
        <Toast
          className={cn(
            "group absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] h-(--toast-height) overflow-hidden rounded-lg border border-popup-border bg-popup shadow-lg select-none",
            "[--y:calc(var(--toast-index)*-8px)] translate-x-(--toast-swipe-x,0px) translate-y-[calc(var(--y)+var(--toast-swipe-y,0px))] scale-[calc(1-var(--toast-index)*0.04)]",
            "not-data-front:not-data-expanded:h-(--toast-front-height)",
            "data-expanded:scale-100 data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*8px))]",
          )}
        >
          <div className="flex items-start gap-2.5 p-4 pr-10">
            <span
              className="flex h-lh w-4 shrink-0 items-center justify-center text-sm"
              aria-hidden="true"
            >
              <CheckIcon className="hidden text-success group-data-[type=success]:block" />
              <ErrorIcon className="hidden text-error group-data-[type=error]:block" />
              <WarningIcon className="hidden text-warning group-data-[type=warning]:block" />
              <InfoIcon className="hidden text-link group-data-[type=info]:block group-data-[type=default]:block" />
              <span className="hidden size-3 animate-spin rounded-full border-[1.5px] border-fg border-t-transparent group-data-[type=loading]:block motion-reduce:animate-none" />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <ToastTitle className="text-sm font-semibold" />
              <ToastDescription className="text-sm text-muted text-pretty empty:hidden" />
              <ToastAction className="mt-1 justify-self-start text-sm text-link hover:underline empty:hidden data-pending:opacity-60" />
            </div>
          </div>
          <ToastClose
            aria-label="Dismiss"
            className="absolute top-3 right-3 grid size-6 place-items-center rounded-sm text-muted hover:bg-hover hover:text-fg"
          >
            <CloseIcon className="size-3.5" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
