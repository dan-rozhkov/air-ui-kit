import {
  AlertDialog as SdkAlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent as SdkAlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import type { ComponentProps, ReactNode } from "react";
import { buttonClass } from "./button";
import { cn } from "./cn";
import { backdropClass, dialogBox } from "./dialog";

export { AlertDialogTrigger };
export const AlertDialog = SdkAlertDialog;

type AlertDialogContentProps = {
  title: ReactNode;
  description: ReactNode;
  /** The agreeing button, like "Remove". */
  confirmLabel: string;
  cancelLabel?: string;
  /** Red confirm button, for something that can't be undone. */
  destructive?: boolean;
};

// A question that needs an answer: no close icon, Escape cancels, the confirm
// button reports "confirm" as the return value.
export function AlertDialogContent({
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive,
}: AlertDialogContentProps) {
  return (
    <>
      <AlertDialogBackdrop className={backdropClass} />
      <SdkAlertDialogContent
        className={cn(dialogBox, "w-[min(26rem,calc(100vw-2rem))] gap-2 p-pad-lg")}
      >
        <AlertDialogTitle className="text-sm font-semibold">{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-muted text-pretty">
          {description}
        </AlertDialogDescription>
        <div className="mt-[calc(var(--spacing-pad-lg)-0.5rem)] flex justify-end gap-2">
          <AlertDialogClose className={buttonClass({})}>{cancelLabel}</AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            className={cn(
              buttonClass({ variant: "primary" }),
              destructive &&
                "border-danger bg-danger hover:border-danger-hover hover:bg-danger-hover",
            )}
          >
            {confirmLabel}
          </AlertDialogClose>
        </div>
      </SdkAlertDialogContent>
    </>
  );
}

export type AlertDialogProps = ComponentProps<typeof SdkAlertDialog>;
