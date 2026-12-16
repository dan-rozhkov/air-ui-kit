import { Field as SdkField, FieldDescription, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input as SdkInput, InputClear, InputGroup } from "@ui-sdk/react/input";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { CloseIcon } from "./icons";

// Text field: 28px, Gray5 border, 2px accent ring on focus (Component.focusColor).
export const fieldBox = cn(
  "flex h-control items-center gap-1.5 rounded-md border border-border bg-surface px-2 text-sm",
  "focus-within:border-focus focus-within:outline-1 focus-within:outline-focus",
  "has-[[aria-invalid=true]]:border-error-border has-[[aria-invalid=true]]:outline-error-border",
  "has-data-disabled:opacity-40",
);

type InputProps = Omit<ComponentProps<typeof SdkInput>, "className"> & {
  /** Content before the text, like an icon. */
  start?: ReactNode;
  clearable?: boolean;
  className?: string;
};

export function Input({ start, clearable, className, ...props }: InputProps) {
  return (
    <InputGroup className={cn(fieldBox, className)}>
      {start ? <span className="flex text-muted">{start}</span> : null}
      <SdkInput
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
        {...props}
      />
      {clearable ? (
        <InputClear aria-label="Clear" className="flex rounded-sm text-muted hover:text-fg">
          <CloseIcon />
        </InputClear>
      ) : null}
    </InputGroup>
  );
}

type FieldProps = Omit<ComponentProps<typeof SdkField>, "className" | "children"> & {
  children: ReactNode;
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  /** Int UI puts the label left of the control in dialogs. */
  inline?: boolean;
  className?: string;
};

export function Field({
  label,
  description,
  error,
  inline,
  className,
  children,
  ...props
}: FieldProps) {
  return (
    <SdkField
      className={cn(
        // Inside a FieldGrid the label column is shared, so the controls line up.
        inline
          ? "grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 in-data-[slot=field-grid]:col-span-2 in-data-[slot=field-grid]:grid-cols-subgrid"
          : "grid gap-1",
        className,
      )}
      {...props}
    >
      <FieldLabel className="text-sm text-fg data-disabled:text-disabled">
        {label}
        {inline ? ":" : null}
      </FieldLabel>
      {children}
      {description ? (
        <FieldDescription className={cn("text-xs text-muted", inline && "col-start-2")}>
          {description}
        </FieldDescription>
      ) : null}
      {error ? (
        <FieldError match className={cn("text-xs text-error", inline && "col-start-2")}>
          {error}
        </FieldError>
      ) : null}
    </SdkField>
  );
}

/** Lines up inline fields: one label column for all of them, as in IDE dialogs. */
export function FieldGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-slot="field-grid"
      className={cn("grid grid-cols-[auto_1fr] gap-x-2 gap-y-3", className)}
    >
      {children}
    </div>
  );
}
