import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { fileSuggestions } from "@/catalog/project";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import type { CommandSection } from "@/ui/command";
import { LazyCommandPalette } from "@/ui/command-lazy";
import { BranchIcon, PlayIcon, PlusIcon, SearchIcon, SettingsIcon, TerminalIcon } from "@/ui/icons";

export const Route = createFileRoute("/command")({ component: CommandPage });

const sections: CommandSection[] = [
  {
    label: "Actions",
    items: [
      { value: "new-session", label: "New Agent Session", icon: <PlusIcon />, shortcut: "mod+n" },
      { value: "run-tests", label: "Run Tests", icon: <PlayIcon />, keywords: ["gradle", "check"] },
      { value: "checkout", label: "Checkout Branch…", icon: <BranchIcon />, keywords: ["git"] },
      { value: "terminal", label: "Open Terminal", icon: <TerminalIcon /> },
      { value: "settings", label: "Settings", icon: <SettingsIcon />, shortcut: "mod+," },
      { value: "cloud", label: "Move Session to Cloud", disabled: true },
    ],
  },
  {
    label: "Files",
    items: fileSuggestions.map(({ value, label, hint, icon }) => ({ value, label, hint, icon })),
  },
];

function CommandPage() {
  const [ran, setRan] = useState("");
  return (
    <Page title="Command">
      <Section title="Search Everywhere: press the button or ⌘K / Ctrl+K, type “rt” for Run Tests">
        <div className="grid gap-2">
          <LazyCommandPalette
            title="Search Everywhere"
            placeholder="Search actions and files"
            shortcut="mod+k"
            sections={sections}
            onAction={setRan}
            trigger={
              <Button>
                <SearchIcon />
                Search Everywhere
              </Button>
            }
          />
          <p className="text-xs text-muted" aria-live="polite">
            {ran ? `Ran ${ran}` : "Nothing run yet"}
          </p>
        </div>
      </Section>
    </Page>
  );
}
