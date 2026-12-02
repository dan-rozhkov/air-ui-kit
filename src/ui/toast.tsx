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
import { CheckIcon, CloseIcon } from "./icons";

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
            "group absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] h-(--toast-height) overflow-hidden rounded-lg border border-popup-border bg-surface shadow-lg select-none",
            "[--y:calc(var(--toast-index)*-8px)] translate-x-(--toast-swipe-x,0px) translate-y-[calc(var(--y)+var(--toast-swipe-y,0px))] scale-[calc(1-var(--toast-index)*0.04)]",
            "transition-[translate,scale,opacity,height] duration-300 ease-out",
            "not-data-front:not-data-expanded:h-(--toast-front-height)",
            "data-expanded:scale-100 data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*8px))]",
            "data-starting-style:transition-none data-starting-style:data-front:[--y:100%]",
            "data-ending-style:opacity-0 data-swiping:transition-none motion-reduce:transition-opacity",
          )}
        >
          <div className="flex items-start gap-2.5 p-4 pr-10">
            <span
              className="flex h-lh w-4 shrink-0 items-center justify-center text-sm"
              aria-hidden="true"
            >
              <CheckIcon className="hidden text-success group-data-[type=success]:block" />
              <span className="hidden size-2.5 rounded-full bg-error group-data-[type=error]:block" />
              <span className="hidden size-2.5 rounded-full bg-warning group-data-[type=warning]:block" />
              <span className="hidden size-2.5 rounded-full bg-accent group-data-[type=info]:block group-data-[type=default]:block" />
              <span className="hidden size-3 animate-spin rounded-full border-[1.5px] border-accent border-t-transparent group-data-[type=loading]:block motion-reduce:animate-none" />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <ToastTitle className="text-sm font-semibold" />
              <ToastDescription className="text-sm text-muted empty:hidden" />
              <ToastAction className="mt-1 justify-self-start text-sm text-link hover:underline empty:hidden data-pending:opacity-60" />
            </div>
          </div>
          <ToastClose
            aria-label="Dismiss"
            className="absolute top-3.5 right-3.5 grid size-5 place-items-center rounded-sm text-muted hover:bg-hover hover:text-fg"
          >
            <CloseIcon className="size-3.5" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
