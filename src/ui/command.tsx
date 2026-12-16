import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandShortcut,
} from "@ui-sdk/react/command";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { type ReactElement, type ReactNode, useState } from "react";
import { cn } from "./cn";
import { backdropClass, dialogBox } from "./dialog";
import { SearchIcon } from "./icons";
import { popupItem } from "./popup";

export type CommandEntry = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Like "mod+shift+a". Runs the command while the palette is open, and shows it. */
  shortcut?: string;
  /** Muted text on the right, like a file's folder. */
  hint?: string;
  keywords?: string[];
  disabled?: boolean;
};

export type CommandSection = { label: string; items: CommandEntry[] };

export type CommandPaletteProps = {
  /** The button that opens it. It receives the trigger's props. */
  trigger: ReactElement;
  /** Opens it from anywhere on the page, like "mod+k". */
  shortcut?: string;
  title: string;
  placeholder: string;
  sections: CommandSection[];
  onAction: (value: string) => void;
  /** Open on mount, for a palette loaded by its first press. */
  defaultOpen?: boolean;
};

// Search Everywhere: 640px popup near the top, search row, grouped results.
// Matched letters are bold.
export function CommandPalette({
  trigger,
  shortcut,
  title,
  placeholder,
  sections,
  onAction,
  defaultOpen = false,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger shortcut={shortcut} render={trigger} />
      <DialogBackdrop className={cn(backdropClass, "bg-black/20")} />
      <DialogContent
        className={cn(dialogBox, "top-[15dvh] bottom-auto w-[min(40rem,calc(100vw-2rem))]")}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <Command
          loop
          onAction={(value) => {
            setOpen(false);
            onAction(value);
          }}
        >
          <div className="flex h-10 items-center gap-2 border-b border-separator px-3.5">
            <SearchIcon className="text-muted" />
            <CommandInput
              aria-label={title}
              placeholder={placeholder}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-placeholder"
            />
          </div>
          <CommandEmpty className="px-4 py-6 text-center text-muted not-data-empty:hidden">
            Nothing found
          </CommandEmpty>
          <CommandList className="max-h-80 overflow-y-auto p-1 empty:hidden">
            {sections.map((section) => (
              <CommandGroup key={section.label} className="not-first:mt-1">
                <CommandGroupLabel className="px-2.5 pt-1.5 pb-1 text-xs text-muted">
                  {section.label}
                </CommandGroupLabel>
                {section.items.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    label={item.label}
                    keywords={item.keywords}
                    shortcut={item.shortcut}
                    disabled={item.disabled}
                    className={cn(popupItem, "data-disabled:opacity-60")}
                  >
                    <CommandItemIcon className="flex w-4 justify-center text-muted">
                      {item.icon}
                    </CommandItemIcon>
                    <CommandItemText className="truncate [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-inherit">
                      {item.label}
                    </CommandItemText>
                    {item.hint ? (
                      <span className="ml-auto truncate text-xs text-muted">{item.hint}</span>
                    ) : null}
                    {item.shortcut ? (
                      <CommandShortcut className="ml-auto pl-4 text-xs text-muted" />
                    ) : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
