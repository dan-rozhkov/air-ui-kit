import {
  Dialog as SdkDialog,
  DialogBackdrop,
  DialogClose as SdkDialogClose,
  DialogContent as SdkDialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import type { ComponentProps, ReactNode } from "react";
import { buttonClass } from "./button";
import { cn } from "./cn";
import { CloseIcon } from "./icons";

export { DialogTrigger };
export const Dialog = SdkDialog;

export const backdropClass =
  "fixed inset-0 z-40 bg-black/40 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none";

export const dialogBox = cn(
  "fixed inset-0 z-50 m-auto flex h-fit max-h-[85dvh] flex-col rounded-lg border border-popup-border bg-panel text-fg shadow-2xl outline-none",
  "transition-[opacity,scale] duration-150 data-starting-style:scale-98 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
);

type DialogContentProps = {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Buttons at the bottom right, usually DialogClose parts. */
  footer?: ReactNode;
  className?: string;
};

// Int UI dialog: title row with a close button, 20px body, buttons bottom right.
export function DialogContent({
  title,
  description,
  children,
  footer,
  className,
}: DialogContentProps) {
  return (
    <>
      <DialogBackdrop className={backdropClass} />
      <SdkDialogContent className={cn(dialogBox, "w-[min(30rem,calc(100vw-2rem))]", className)}>
        <div className="flex h-10 shrink-0 items-center gap-2 pr-2 pl-pad-lg">
          <DialogTitle className="flex-1 truncate text-sm font-semibold">{title}</DialogTitle>
          <SdkDialogClose
            aria-label="Close"
            className={buttonClass({ variant: "ghost", icon: true })}
          >
            <CloseIcon />
          </SdkDialogClose>
        </div>
        <div className="grid gap-4 overflow-y-auto px-pad-lg pt-1 pb-pad-lg">
          {description ? (
            <DialogDescription className="text-muted">{description}</DialogDescription>
          ) : null}
          {children}
        </div>
        {footer ? <div className="flex justify-end gap-2 px-pad-lg pb-4">{footer}</div> : null}
      </SdkDialogContent>
    </>
  );
}

type DialogCloseProps = Omit<ComponentProps<typeof SdkDialogClose>, "className"> & {
  variant?: "primary" | "secondary";
};

/** A footer button that closes the dialog. Its value is the dialog's returnValue. */
export function DialogClose({ variant = "secondary", ...props }: DialogCloseProps) {
  return <SdkDialogClose className={buttonClass({ variant })} {...props} />;
}
