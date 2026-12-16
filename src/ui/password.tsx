import {
  PasswordInput as SdkPasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import type { ComponentProps } from "react";
import { cn } from "./cn";
import { EyeIcon, EyeOffIcon } from "./icons";
import { fieldBox } from "./input";

type PasswordInputProps = Omit<
  ComponentProps<typeof SdkPasswordInput>,
  "className" | "children"
> & {
  placeholder?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  className?: string;
};

/** A secret value: hidden as dots, with an eye button that shows it. */
export function PasswordInput({
  placeholder,
  "aria-label": label,
  "aria-invalid": invalid,
  className,
  ...props
}: PasswordInputProps) {
  return (
    // A stored secret, not the user's own password: keep password managers out.
    <SdkPasswordInput autoComplete="off" className={cn(fieldBox, "pr-1", className)} {...props}>
      <PasswordInputControl
        aria-label={label}
        aria-invalid={invalid}
        placeholder={placeholder}
        data-1p-ignore
        className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none placeholder:font-sans placeholder:text-placeholder"
      />
      <PasswordInputToggle
        aria-label={label ? `Show ${label}` : "Show value"}
        className="group grid size-6 shrink-0 place-items-center rounded-sm text-muted outline-none hover:bg-hover hover:text-fg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus"
      >
        <EyeIcon className="group-data-visible:hidden" />
        <EyeOffIcon className="hidden group-data-visible:block" />
      </PasswordInputToggle>
    </SdkPasswordInput>
  );
}
