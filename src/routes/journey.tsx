import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import { Button } from "@/ui/button";
import { JourneyCanvas } from "@/catalog/journey-canvas";
import { journey, source } from "@/catalog/journey";
import { ScreenPage } from "@/catalog/screen";
import { cn, focusRing } from "@/ui/cn";
import { ArrowUpRightIcon, CheckIcon, CopyIcon } from "@/ui/icons";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/journey")({ component: JourneyPage });

// A UI journey review: a coding agent captured every screen and state of a phone app's
// sign-up, and lays them out as a flow to review on a pan and zoom canvas. The screens are
// Linear Mobile's onboarding from Mobbin.

const screenCount =
  journey.nodes.filter((node) => node.kind === "screen").length +
  journey.groups.reduce((sum, group) => sum + group.states.length, 0);

const command = "air skills add ui-journey-review";

/** The install command in a code well, with a copy button that confirms for a moment. */
function InstallCommand() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex h-control items-center gap-1 rounded-md border border-border pr-0.5 pl-2.5">
      <code className="font-mono text-xs text-muted">{command}</code>
      <Tooltip content={copied ? "Copied" : "Copy command"}>
        <Button
          variant="ghost"
          icon
          aria-label="Copy command"
          className="size-6"
          onClick={() => {
            void navigator.clipboard?.writeText(command).catch(() => undefined);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
        </Button>
      </Tooltip>
    </div>
  );
}

function JourneyPage() {
  return (
    <ScreenPage title="Journey review screen" testId="journey-screen">
      <AirRail active="projects" />
      <section
        aria-label="UI journey review"
        className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
      >
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-separator px-pad">
          <h2 className="text-sm font-semibold">UI journey review</h2>
          <p className="flex min-w-0 items-baseline gap-1 truncate text-sm text-muted">
            {journey.name} · {screenCount} screens · from
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "rounded-sm underline-offset-2 hover:text-fg hover:underline",
                focusRing,
              )}
            >
              Mobbin
            </a>
          </p>
          <div className="ml-auto flex items-center gap-3">
            <InstallCommand />
            <a
              href="https://github.com/dan-rozhkov/air-ui-kit"
              target="_blank"
              rel="noreferrer"
              className={cn(
                "flex h-control items-center gap-1 rounded-sm text-sm text-muted hover:text-fg",
                focusRing,
              )}
            >
              GitHub
              <ArrowUpRightIcon />
            </a>
          </div>
        </header>
        <JourneyCanvas journey={journey} />
      </section>
      <SideToolbar />
    </ScreenPage>
  );
}
