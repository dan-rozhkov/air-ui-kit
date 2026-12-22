import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  createTriggerMenuController,
  type TriggerMenuDataItem,
} from "@ui-sdk/react/trigger-menu";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "./button";
import { ArrowUpIcon, CloseIcon, FileIcon, PlusIcon, StopIcon } from "./icons";
import { cn, focusRing } from "./cn";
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
  /** Enter or the send button sends, Shift+Enter starts a new line. */
  onSubmit: (text: string) => void;
  /** The agent is working: the send button turns into Stop and Enter waits. */
  running?: boolean;
  onStop?: () => void;
  /** Controls after the add-file button, like the agent picker. */
  start?: ReactNode;
  /** Controls before the send button. */
  end?: ReactNode;
  /** What the message is about, above the text: a PromptContext. */
  context?: ReactNode;
  /** The whole box is an editor well and the text starts five lines tall, as on the New Task page. */
  well?: boolean;
  className?: string;
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The "@" items whose `@label` is in the text, in the order they appear. */
function mentionedFiles(text: string, triggers: PromptTrigger[]) {
  const files = triggers.find((t) => t.char === "@")?.items ?? [];
  return files
    .map((item) => ({ item, at: text.search(new RegExp(`@${escape(item.label)}(?=\\s|$)`)) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}

// Agent chat input: a bordered box that grows with the text, suggestions at the
// caret after @ or /, the files the message mentions as chips above the text, a
// row of controls under it. Send is off while the text is empty and turns into
// Stop while the agent runs.
export function PromptInput({
  triggers,
  onSubmit,
  running = false,
  onStop,
  start,
  end,
  context,
  well = false,
  className,
  ...props
}: PromptInputProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const [menu] = useState(() => createTriggerMenuController());
  const byChar = new Map(triggers.map((t) => [t.char, t]));
  const files = mentionedFiles(text, triggers);
  const canSend = !running && text.trim().length > 0;

  // Writes the field the way typing would, so the trigger menu and `text` follow.
  function write(value: string, caret = value.length) {
    const el = field.current;
    if (!el) return;
    el.value = value;
    el.focus();
    el.setSelectionRange(caret, caret);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function send() {
    const value = field.current?.value.trim() ?? "";
    if (!value || running) return;
    onSubmit(value);
    write("");
  }

  // Types "@" at the caret and opens the file list, as if typed.
  function addFile() {
    const el = field.current;
    if (!el) return;
    menu.focus();
    const before = el.value.slice(0, el.selectionStart ?? el.value.length);
    if (before && !/\s$/.test(before)) menu.insert(" ");
    void menu.open({ trigger: "@" });
  }

  function removeFile(label: string) {
    const el = field.current;
    if (!el) return;
    write(
      el.value.replace(new RegExp(`@${escape(label)}(?=\\s|$) ?`, "g"), "").replace(/ {2,}/g, " "),
    );
  }

  return (
    <div
      className={cn(
        "grid gap-1 rounded-lg border border-border bg-surface p-2 focus-within:border-focus focus-within:outline-1 focus-within:outline-focus",
        // The code block well: Gray1 in dark, Gray13 in light, so it shows on a white panel.
        well && "bg-code-block-bg",
        className,
      )}
    >
      {context}
      {files.length ? (
        <ul aria-label="Files in context" className="flex flex-wrap gap-1">
          {files.map((file) => (
            <li
              key={file.value}
              title={file.value}
              className="flex h-row items-center gap-1 rounded-md border border-border pr-0.5 pl-1.5 text-xs"
            >
              <span className="text-muted">{file.icon ?? <FileIcon />}</span>
              <span className="max-w-48 truncate">{file.label}</span>
              <button
                type="button"
                aria-label={`Remove ${file.label}`}
                onClick={() => removeFile(file.label)}
                className="relative grid size-5 place-items-center rounded-sm text-muted outline-none after:absolute after:-inset-0.5 hover:bg-hover hover:text-fg focus-visible:outline-1 focus-visible:outline-focus"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <TriggerMenu
        triggers={triggers.map(({ char, items, boundary }) => ({
          char,
          boundary,
          items: items.map(({ value, label }) => ({ value, label })),
        }))}
        onOpenChange={setMenuOpen}
        controller={menu}
      >
        <TriggerMenuInput
          ref={field}
          rows={1}
          {...props}
          onInput={(event) => setText(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            if (menuOpen) return;
            event.preventDefault();
            send();
          }}
          className={cn(
            "field-sizing-content block max-h-48 min-h-[2lh] w-full resize-none bg-transparent px-1.5 pt-1 text-sm outline-none placeholder:text-placeholder",
            well && "max-h-80 min-h-[5lh]",
          )}
        />
        <TriggerMenuContent
          side="top"
          align="start"
          sideOffset={6}
          className={cn(popupContent, "w-80 min-w-0 data-[trigger='/']:font-mono")}
        >
          <TriggerMenuEmpty className="flex h-row items-center px-2 text-muted not-data-empty:hidden">
            No matches
          </TriggerMenuEmpty>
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
      <div className="flex items-center gap-1">
        {byChar.has("@") ? (
          <Button variant="ghost" icon aria-label="Add file" onClick={addFile}>
            <PlusIcon />
          </Button>
        ) : null}
        {start}
        <div className="ml-auto flex items-center gap-1">
          {end}
          {running ? (
            <Button variant="secondary" icon aria-label="Stop" onClick={onStop}>
              <StopIcon />
            </Button>
          ) : (
            <Button
              variant="primary"
              icon
              aria-label="Send"
              disabled={!canSend}
              onClick={send}
              className="data-disabled:border-transparent data-disabled:bg-hover data-disabled:text-disabled data-disabled:opacity-100"
            >
              <ArrowUpIcon />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A sent message. Files picked with @ and a leading /command read as references,
 * not raw text: a chip with the file's icon, a command in mono.
 */
export function PromptMessage({
  children,
  triggers,
  className,
}: {
  children: string;
  triggers: PromptTrigger[];
  className?: string;
}) {
  const files = new Map(
    (triggers.find((t) => t.char === "@")?.items ?? []).map((item) => [item.label, item]),
  );
  const commands = new Set(
    triggers.filter((t) => t.char === "/").flatMap((t) => t.items.map((i) => i.label)),
  );
  const command = /^\/(\S+)/.exec(children)?.[1];
  const isCommand = command !== undefined && commands.has(command);
  const rest = isCommand ? children.slice(command.length + 1) : children;
  const labels = [...files.keys()].sort((a, b) => b.length - a.length).map(escape);
  const parts = labels.length ? rest.split(new RegExp(`@(${labels.join("|")})(?=\\s|$)`)) : [rest];

  return (
    <div
      className={cn(
        "rounded-lg bg-hover px-3 py-1.5 text-sm wrap-break-word whitespace-pre-wrap",
        className,
      )}
    >
      {isCommand ? <span className="font-mono text-link">/{command}</span> : null}
      {parts.map((part, i) => {
        // split() with one capture group puts the matched labels at odd places.
        const file = i % 2 === 1 ? files.get(part) : undefined;
        return file ? (
          <span
            key={i}
            title={file.value}
            className="mx-px inline-flex items-center gap-1 rounded-sm bg-hover px-1 align-top"
          >
            <span className="text-muted">{file.icon ?? <FileIcon />}</span>
            <span className="sr-only">@</span>
            {file.label}
          </span>
        ) : (
          part
        );
      })}
    </div>
  );
}

/**
 * What a message will be about, pinned above the text: the step selected on a canvas,
 * a run, a file. An info-tinted card with the thing's name, a two-line excerpt and a
 * close button that unpins it.
 */
export function PromptContext({
  icon,
  title,
  children,
  onRemove,
}: {
  icon?: ReactNode;
  title: string;
  /** An excerpt, cut to two lines. */
  children?: ReactNode;
  onRemove?: () => void;
}) {
  return (
    <section
      aria-label={`Context: ${title}`}
      className="grid grid-cols-[16px_minmax(0,1fr)_auto] gap-x-2 rounded-md border border-banner-info-border bg-banner-info-bg py-2 pr-2 pl-2.5 text-sm"
    >
      <span className="flex h-lh items-center text-link">{icon}</span>
      <div className="grid min-w-0 gap-0.5">
        <p className="truncate font-medium">{title}</p>
        {children ? <p className="line-clamp-2 text-xs text-muted">{children}</p> : null}
      </div>
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${title} from the message`}
          onClick={onRemove}
          className={cn(
            "-my-0.5 grid size-6 place-items-center rounded-sm text-muted hover:bg-hover hover:text-fg",
            focusRing,
          )}
        >
          <CloseIcon />
        </button>
      ) : null}
    </section>
  );
}
