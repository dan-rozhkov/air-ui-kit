import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  type TriggerMenuDataItem,
} from "@ui-sdk/react/trigger-menu";
import { type ReactNode, useRef, useState } from "react";
import { cn } from "./cn";
import { popupContent, popupItem } from "./popup";

export type PromptSuggestion = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Muted text after the label, like a file's folder or what a command does. */
  hint?: string;
};

export type PromptTrigger = {
  /** "@" for files and context, "/" for commands. */
  char: string;
  items: PromptSuggestion[];
  /** "start" offers it only at the start of the text, like slash commands. */
  boundary?: "start";
};

type PromptInputProps = {
  "aria-label": string;
  placeholder: string;
  triggers: PromptTrigger[];
  /** Enter sends, Shift+Enter starts a new line. */
  onSubmit: (text: string) => void;
  /** Controls under the text, like the agent picker. */
  start?: ReactNode;
  /** The send button. */
  end?: ReactNode;
  className?: string;
};

// Agent chat input: a bordered box that grows with the text, suggestions at the
// caret after @ or /, a row of controls under the text.
export function PromptInput({
  triggers,
  onSubmit,
  start,
  end,
  className,
  ...props
}: PromptInputProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const byChar = new Map(triggers.map((t) => [t.char, t]));

  return (
    <div
      className={cn(
        "grid gap-1 rounded-lg border border-border bg-surface p-2 focus-within:border-focus focus-within:outline-1 focus-within:outline-focus",
        className,
      )}
    >
      <TriggerMenu
        triggers={triggers.map(({ char, items, boundary }) => ({
          char,
          boundary,
          items: items.map(({ value, label }) => ({ value, label })),
        }))}
        onOpenChange={setMenuOpen}
      >
        <TriggerMenuInput
          ref={field}
          rows={1}
          {...props}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            if (menuOpen) return;
            event.preventDefault();
            const text = event.currentTarget.value.trim();
            if (!text) return;
            onSubmit(text);
            event.currentTarget.value = "";
            event.currentTarget.dispatchEvent(new Event("input", { bubbles: true }));
          }}
          className="field-sizing-content block max-h-48 min-h-10 w-full resize-none bg-transparent px-1 text-sm outline-none placeholder:text-disabled"
        />
        <TriggerMenuContent
          side="top"
          align="start"
          sideOffset={6}
          className={cn(popupContent, "w-80 min-w-0 data-[trigger='/']:font-mono")}
        >
          <TriggerMenuEmpty className="px-2 py-1 text-muted">No matches</TriggerMenuEmpty>
          <TriggerMenuList>
            {(state) => {
              const source = byChar.get(state.trigger ?? "");
              const found = new Map(source?.items.map((item) => [item.value, item]));
              return (state.items as TriggerMenuDataItem[]).map(({ value, label }) => {
                const item = found.get(String(value));
                return (
                  <TriggerMenuItem
                    key={String(value)}
                    value={value}
                    label={label}
                    className={popupItem}
                  >
                    {item?.icon ? (
                      <TriggerMenuItemIcon className="flex w-4 justify-center text-muted">
                        {item.icon}
                      </TriggerMenuItemIcon>
                    ) : null}
                    <span className="truncate">{label}</span>
                    {item?.hint ? (
                      <span className="ml-auto truncate pl-3 font-sans text-xs text-muted">
                        {item.hint}
                      </span>
                    ) : null}
                  </TriggerMenuItem>
                );
              });
            }}
          </TriggerMenuList>
        </TriggerMenuContent>
      </TriggerMenu>
      {start || end ? (
        <div className="flex items-center gap-1">
          {start}
          <div className="ml-auto flex items-center gap-1">{end}</div>
        </div>
      ) : null}
    </div>
  );
}
