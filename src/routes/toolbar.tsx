import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { PlusIcon, RefreshIcon, SidebarIcon, TerminalIcon } from "@/ui/icons";
import { Toolbar, ToolbarButton, ToolbarSeparator, ToolbarToggle } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/toolbar")({ component: ToolbarPage });

function ToolbarPage() {
  const [last, setLast] = useState("");
  return (
    <Page title="Toolbar">
      <Section title="Tool window header: Tab enters once, arrow keys move inside">
        <div className="grid w-full gap-2">
          <div className="flex h-10 w-full max-w-96 items-center rounded-md border border-separator bg-card pr-1 pl-3">
            <span className="text-sm font-semibold">Sessions</span>
            <Toolbar aria-label="Sessions actions" className="ml-auto">
              <Tooltip content="New session" shortcut="mod+n">
                <ToolbarButton aria-label="New session" onClick={() => setLast("New session")}>
                  <PlusIcon />
                </ToolbarButton>
              </Tooltip>
              <Tooltip content="Refresh">
                <ToolbarButton aria-label="Refresh" onClick={() => setLast("Refresh")}>
                  <RefreshIcon />
                </ToolbarButton>
              </Tooltip>
              <ToolbarSeparator />
              <Tooltip content="Show terminal">
                <ToolbarToggle
                  aria-label="Show terminal"
                  onPressedChange={(on) => setLast(on ? "Terminal shown" : "Terminal hidden")}
                >
                  <TerminalIcon />
                </ToolbarToggle>
              </Tooltip>
              <Tooltip content="Show sidebar">
                <ToolbarToggle aria-label="Show sidebar" defaultPressed>
                  <SidebarIcon />
                </ToolbarToggle>
              </Tooltip>
            </Toolbar>
          </div>
          <p className="text-xs text-muted" aria-live="polite">
            {last || "Nothing pressed yet"}
          </p>
        </div>
      </Section>
      <Section title="Disabled">
        <Toolbar
          aria-label="Disabled actions"
          disabled
          // The first icon, not its button, starts on the title's line.
          className="-ml-[calc((var(--spacing-control)-16px)/2)]"
        >
          <ToolbarButton aria-label="New session">
            <PlusIcon />
          </ToolbarButton>
          <ToolbarButton aria-label="Refresh">
            <RefreshIcon />
          </ToolbarButton>
        </Toolbar>
      </Section>
    </Page>
  );
}
