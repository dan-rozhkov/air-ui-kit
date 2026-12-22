import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
} from "@ui-sdk/react/combobox";
import { Fragment, type ReactNode, useId, useState } from "react";
import { chipButtonClass } from "./chip";
import { cn } from "./cn";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "./icons";
import { popupContent, popupItem } from "./popup";

export type ChipOption = { value: string; label: string; icon?: ReactNode };
export type ChipOptionGroup = { label: string; options: ChipOption[] };

type ChipPickerProps = {
  groups: ChipOptionGroup[];
  /** What the chip is for, like "Who reviews the PR". Read out after the picked option. */
  "aria-label": string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  empty?: string;
  className?: string;
};

// A chip that opens a search field over a grouped list: who runs a step, which
// document it reads. The search sits inside the popup, so the chip stays one tab stop.
export function ChipPicker({
  groups,
  "aria-label": label,
  onValueChange,
  searchLabel = "Search",
  searchPlaceholder = "Search…",
  empty = "Nothing found",
  className,
  ...props
}: ChipPickerProps) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState("");
  const id = useId();
  const options = groups.flatMap((group) => group.options);
  const byValue = new Map(options.map((option) => [option.value, option]));

  return (
    <Combobox
      itemToLabel={(value: string) => byValue.get(value)?.label ?? value}
      query={query}
      onQueryChange={setQuery}
      onOpenChange={(open) => open && setQuery("")}
      onOpenChangeComplete={(open) => !open && button?.focus()}
      onValueChange={(value) => {
        if (typeof value === "string") onValueChange?.(value);
      }}
      {...props}
    >
      <ComboboxTrigger
        ref={setButton}
        aria-labelledby={`${id}-value ${id}-label`}
        className={cn(chipButtonClass, "pr-1", className)}
      >
        <ComboboxValue>
          {(state) => {
            const option = byValue.get(state.value as string);
            return (
              <>
                {option?.icon}
                <span id={`${id}-value`} className="truncate">
                  {option?.label ?? "Choose"}
                </span>
              </>
            );
          }}
        </ComboboxValue>
        <span id={`${id}-label`} hidden>
          {label}
        </span>
        <ChevronDownIcon className="size-3 text-muted" />
      </ComboboxTrigger>
      <ComboboxContent
        anchor={button}
        align="start"
        sideOffset={4}
        className={cn(popupContent, "w-60 min-w-0 p-0")}
      >
        <div className="flex h-control items-center gap-2 border-b border-separator px-2.5">
          <SearchIcon className="shrink-0 text-muted" />
          <ComboboxInput
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-placeholder"
          />
        </div>
        <ComboboxEmpty className="px-2.5 py-2 text-muted not-data-empty:hidden">
          {empty}
        </ComboboxEmpty>
        <ComboboxList className="p-1 empty:hidden">
          {groups.map((group, index) => (
            <Fragment key={group.label}>
              {index > 0 ? <ComboboxSeparator className="mx-2 my-1 h-px bg-separator" /> : null}
              <ComboboxGroup>
                <ComboboxGroupLabel className="flex h-row items-center px-2.5 text-xs text-muted">
                  {group.label}
                </ComboboxGroupLabel>
                {group.options.map((option) => (
                  <ComboboxItem
                    key={option.value}
                    value={option.value}
                    label={option.label}
                    className={cn(popupItem, "pr-1.5")}
                  >
                    {option.icon ? (
                      <span className="flex w-5 shrink-0 justify-center">{option.icon}</span>
                    ) : null}
                    <span className="flex-1 truncate">{option.label}</span>
                    <ComboboxItemIndicator className="flex text-fg">
                      <CheckIcon />
                    </ComboboxItemIndicator>
                  </ComboboxItem>
                ))}
              </ComboboxGroup>
            </Fragment>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
