import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxValue,
} from "@ui-sdk/react/combobox";
import { Avatar } from "./avatar";
import { cn } from "./cn";
import { CheckIcon, CloseIcon } from "./icons";
import { fieldBox } from "./input";
import { popupContent, popupItem } from "./popup";

export type Person = { value: string; name: string; email: string };

type PeoplePickerProps = {
  people: Person[];
  "aria-label": string;
  placeholder?: string;
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  name?: string;
  className?: string;
};

// Invite field: chosen people become chips with an avatar, typing searches by
// name or email, Backspace removes the last chip.
export function PeoplePicker({
  people,
  placeholder,
  onValueChange,
  className,
  "aria-label": label,
  ...props
}: PeoplePickerProps) {
  const byValue = new Map(people.map((person) => [person.value, person]));
  return (
    <Combobox
      multiple
      keepQuery={false}
      itemToLabel={(value: string) => byValue.get(value)?.name ?? value}
      onValueChange={(value) => onValueChange?.(value as string[])}
      {...props}
    >
      <ComboboxChips
        className={cn(
          fieldBox,
          "h-auto min-h-control flex-wrap gap-1 py-[3px] has-data-[slot=combobox-chip]:pl-[3px]",
          className,
        )}
      >
        <ComboboxValue>
          {(state) =>
            (state.value as string[]).map((value, index) => (
              <ComboboxChip
                key={value}
                value={value}
                className="inline-flex h-5 items-center gap-1.5 rounded-sm bg-hover pr-0.5 pl-0.5 text-sm outline-none data-highlighted:bg-selection"
              >
                <Avatar
                  name={state.labels[index] ?? value}
                  size="sm"
                  className="size-4 text-[8px]"
                />
                {state.labels[index]}
                <ComboboxChipRemove
                  aria-label={`Remove ${state.labels[index]}`}
                  className="grid size-4 place-items-center rounded-sm text-muted hover:bg-pressed hover:text-fg"
                >
                  <CloseIcon className="size-3" />
                </ComboboxChipRemove>
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxInput
          aria-label={label}
          placeholder={placeholder}
          className="h-5 min-w-24 flex-1 bg-transparent outline-none placeholder:text-disabled"
        />
      </ComboboxChips>
      <ComboboxContent sideOffset={4} className={cn(popupContent, "w-(--anchor-width)")}>
        <ComboboxEmpty className="px-2.5 py-1.5 text-muted empty:hidden">
          No one found
        </ComboboxEmpty>
        <ComboboxList>
          {people.map((person) => (
            <ComboboxItem
              key={person.value}
              value={person.value}
              label={person.name}
              keywords={[person.email]}
              className={cn(popupItem, "h-auto min-h-row gap-2.5 py-1.5")}
            >
              <Avatar name={person.name} size="sm" />
              <span className="truncate">{person.name}</span>
              <span className="truncate text-xs text-muted">{person.email}</span>
              <ComboboxItemIndicator className="ml-auto flex text-fg">
                <CheckIcon />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
