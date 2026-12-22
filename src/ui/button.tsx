import { Button as SdkButton } from "@ui-sdk/react/button";
import type { ComponentProps } from "react";
import { cn, focusRing } from "./cn";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  // Button.default: Blue6 fill, white text.
  primary: "bg-accent text-on-accent border-accent hover:bg-accent-hover hover:border-accent-hover",
  // Button: panel fill, Gray5 border.
  secondary: "bg-surface text-fg border-border hover:bg-hover",
  // Toolbar action: no border until hover.
  ghost: "bg-transparent text-fg border-transparent hover:bg-hover data-pressed:bg-pressed",
};

type ButtonProps = Omit<ComponentProps<typeof SdkButton>, "className"> & {
  variant?: Variant;
  /** Square 28px button for a single icon. Give it an aria-label. */
  icon?: boolean;
  className?: string;
};

/** Button classes, shared with toolbar buttons and dialog close parts. */
export function buttonClass({
  variant = "secondary",
  icon,
}: {
  variant?: Variant;
  icon?: boolean;
}) {
  return cn(
    "inline-flex h-control shrink-0 items-center justify-center gap-1.5 rounded-md border text-sm whitespace-nowrap select-none",
    "data-disabled:pointer-events-none data-disabled:opacity-40",
    "[&_svg]:shrink-0",
    // Pending: the label fades out in place and a ring spins over it, so the width holds.
    // Opacity, not visibility, keeps the label in the accessible name.
    "data-pending:relative data-pending:cursor-progress data-pending:text-transparent data-pending:[&>*]:opacity-0",
    "data-pending:after:absolute data-pending:after:inset-0 data-pending:after:m-auto data-pending:after:size-3.5 data-pending:after:animate-spin data-pending:after:rounded-full data-pending:after:border-[1.5px] motion-reduce:data-pending:after:animate-none",
    variant === "primary" ? "data-pending:after:border-on-accent" : "data-pending:after:border-fg",
    "data-pending:after:border-t-transparent",
    icon ? "w-control px-0" : "min-w-18 px-3.5",
    variants[variant],
    focusRing,
  );
}

export function Button({ variant = "secondary", icon, className, ...props }: ButtonProps) {
  return (
    <SdkButton
      data-variant={variant}
      className={cn(buttonClass({ variant, icon }), className)}
      {...props}
    />
  );
}
