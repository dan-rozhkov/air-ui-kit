import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import {
  BranchIcon,
  CopyIcon,
  MoreIcon,
  PlayIcon,
  PlusIcon,
  TerminalIcon,
  TrashIcon,
} from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/ui/menu";

export const Route = createFileRoute("/menu")({ component: MenuPage });

function MenuPage() {
  const [last, setLast] = useState("");
  return (
    <Page title="Menu">
      <Section title="Session actions: icons where they help, muted shortcuts on the right">
        <div className="grid gap-2">
          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  icon
                  aria-label="Session actions"
                  // The icon, not its button, starts on the text's line.
                  className="-ml-[calc((var(--spacing-control)-16px)/2)]"
                />
              }
            >
              <MoreIcon />
            </MenuTrigger>
            <MenuContent>
              <MenuItem
                value="new"
                icon={<PlusIcon />}
                shortcut="mod+n"
                onSelect={() => setLast("New Agent Session")}
              >
                New Agent Session
              </MenuItem>
              <MenuItem
                value="run"
                icon={<PlayIcon />}
                shortcut="ctrl+r"
                onSelect={() => setLast("Run Tests")}
              >
                Run Tests
              </MenuItem>
              <MenuItem
                value="diff"
                icon={<BranchIcon />}
                shortcut="mod+d"
                onSelect={() => setLast("Show Diff")}
              >
                Show Diff
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                value="rename"
                icon={null}
                shortcut="shift+f6"
                onSelect={() => setLast("Rename Session…")}
              >
                Rename Session…
              </MenuItem>
              <MenuItem value="worktree" icon={null} onSelect={() => setLast("Open in Worktree")}>
                Open in Worktree
              </MenuItem>
              <MenuItem
                value="terminal"
                icon={<TerminalIcon />}
                shortcut="alt+f12"
                onSelect={() => setLast("Open in Terminal")}
              >
                Open in Terminal
              </MenuItem>
              <MenuItem
                value="copy"
                icon={<CopyIcon />}
                shortcut="shift+mod+c"
                onSelect={() => setLast("Copy Path")}
              >
                Copy Path
              </MenuItem>
              <MenuSeparator />
              <MenuItem value="cloud" icon={null} disabled>
                Move Session to Cloud
              </MenuItem>
              <MenuItem
                value="delete"
                icon={<TrashIcon />}
                shortcut="mod+backspace"
                onSelect={() => setLast("Delete Session")}
              >
                Delete Session
              </MenuItem>
            </MenuContent>
          </Menu>
          <p className="text-xs text-muted" aria-live="polite">
            {last ? `Chose ${last}` : "Nothing chosen yet"}
          </p>
        </div>
      </Section>
      <Section title="Text only: no icon column">
        <Menu>
          <MenuTrigger render={<Button />}>Sort by</MenuTrigger>
          <MenuContent>
            <MenuItem value="updated" selected>
              Last updated
            </MenuItem>
            <MenuItem value="created">Created</MenuItem>
            <MenuItem value="name">Name</MenuItem>
            <MenuItem value="status">Status</MenuItem>
          </MenuContent>
        </Menu>
      </Section>
    </Page>
  );
}
