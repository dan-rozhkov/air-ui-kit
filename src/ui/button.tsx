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
    "transition-colors duration-100 data-disabled:pointer-events-none data-disabled:opacity-40",
    "data-pending:cursor-progress [&_svg]:shrink-0",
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
