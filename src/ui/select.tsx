import {
  Select as SdkSelect,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import type { ReactNode } from "react";
import { cn, focusRing } from "./cn";
import { CheckIcon, ChevronDownIcon } from "./icons";
import { popupContent, popupItem } from "./popup";

type Option = {
  value: string;
  label: string;
  disabled?: boolean;
  /** A 16px icon before the label, in the list and in the field: a worker's mark. */
  icon?: ReactNode;
};

type SelectProps = {
  options: Option[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  className?: string;
  "aria-label"?: string;
};

/** Combo box without typing: the Int UI drop-down list. */
export function Select({ options, className, "aria-label": ariaLabel, ...props }: SelectProps) {
  return (
    <SdkSelect items={options} {...props}>
      <SelectTrigger
        aria-label={ariaLabel}
        className={cn(
          "flex h-control min-w-32 items-center justify-between gap-2 rounded-md border border-border bg-surface pr-1 pl-2 text-sm",
          "data-open:border-focus data-disabled:opacity-40",
          focusRing,
          className,
        )}
      >
        <SelectValue className="flex min-w-0 items-center gap-2 truncate data-placeholder:text-placeholder">
          {(state) => {
            const option = options.find((o) => o.value === state.value);
            return (
              <>
                {option?.icon ? <span className="flex shrink-0">{option.icon}</span> : null}
                <span className="truncate">
                  {state.placeholder ? props.placeholder : state.label}
                </span>
              </>
            );
          }}
        </SelectValue>
        <ChevronDownIcon className="text-muted" />
      </SelectTrigger>
      <SelectContent sideOffset={4} className={popupContent}>
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            disabled={o.disabled}
            className={cn(popupItem, "pr-1.5")}
          >
            {o.icon ? <span className="flex shrink-0">{o.icon}</span> : null}
            <SelectItemText className="flex-1 truncate">{o.label}</SelectItemText>
            <SelectItemIndicator className="flex text-fg">
              <CheckIcon />
            </SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </SdkSelect>
  );
}
