import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { AirRail, SideToolbar } from "@/catalog/air-shell";
import {
  type AppMap,
  type AppMapBug,
  type AppMapScreen,
  type AppMapTest,
  type AppMapTone,
  appMaps,
} from "@/catalog/app-map";
import { AppMapCanvas, AreaDot } from "@/catalog/app-map-canvas";
import { ScreenPage } from "@/catalog/screen";
import { Badge, type BadgeTone } from "@/ui/badge";
import { Button } from "@/ui/button";
import { cn, focusRing } from "@/ui/cn";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ErrorIcon,
  MoreIcon,
  SearchIcon,
} from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/ui/menu";
import { SegmentedControl } from "@/ui/segmented";
import { Select } from "@/ui/select";
import { StatusIcon } from "@/ui/status-icon";
import { Toolbar, ToolbarButton } from "@/ui/toolbar";
import { Tooltip } from "@/ui/tooltip";

export const Route = createFileRoute("/app-map")({ component: AppMapPage });

// The app under test as a test agent's runs saw it: every screen they reached, grouped by
// the app's areas, the taps between screens, and for one screen its captures, bugs,
// transitions and the tests that pass through it. A phone app and a desktop web app.

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

function toneOf(map: AppMap, areaId: string): AppMapTone {
  const area = map.areas.find((item) => item.id === areaId);
  if (!area) throw new Error(`No area ${areaId}`);
  return area.tone;
}

const platformLabel: Record<AppMap["platform"], string> = { ios: "iOS", web: "Web" };

const severityTone: Record<AppMapBug["severity"], BadgeTone> = {
  critical: "error",
  major: "warning",
  minor: "neutral",
};

/** A test's result: the done mark when it passed, the error mark when it failed. */
function TestMark({ status }: { status: AppMapTest["status"] }) {
  return status === "passed" ? (
    <StatusIcon status="done" label="Passed" />
  ) : (
    <>
      <ErrorIcon className="shrink-0 text-error" />
      <span className="sr-only">Failed</span>
    </>
  );
}

// ---------- Map ----------

/** The areas with their colour and screen count, floating over the map's top-left corner. */
function Legend({ map }: { map: AppMap }) {
  return (
    <ul
      aria-label="Areas"
      data-map-overlay
      className="absolute top-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-x-3 gap-y-1 rounded-md border border-popup-border bg-popup px-2.5 py-1.5 text-xs shadow-md"
    >
      {map.areas.map((area) => (
        <li key={area.id} className="flex items-center gap-1.5">
          <AreaDot tone={area.tone} />
          {area.name}
          <span className="text-muted tabular-nums">
            {map.screens.filter((screen) => screen.area === area.id).length}
          </span>
        </li>
      ))}
    </ul>
  );
}

function MapPanel({
  map,
  onMap,
  selectedId,
  onSelect,
}: {
  map: AppMap;
  onMap: (app: string) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [runs, setRuns] = useState("all");
  return (
    <section
      aria-label="App map"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-separator bg-panel"
    >
      <header className="flex h-10 shrink-0 items-center gap-2 pr-pad pl-inset">
        <Menu>
          <MenuTrigger
            render={
              <button
                type="button"
                aria-label={`App: ${map.app} ${platformLabel[map.platform]}`}
                className={cn(
                  "flex h-control min-w-0 items-center gap-1.5 rounded-md px-2.5 hover:bg-hover data-open:bg-hover",
                  focusRing,
                )}
              />
            }
          >
            <h2 className="truncate text-sm font-semibold">{map.app}</h2>
            <span className="text-sm text-muted">{platformLabel[map.platform]}</span>
            <ChevronDownIcon className="shrink-0 text-muted" />
          </MenuTrigger>
          <MenuContent align="start">
            {appMaps.map((item) => (
              <MenuItem
                key={item.app}
                value={item.app}
                selected={item.app === map.app}
                onSelect={() => onMap(item.app)}
              >
                {item.app} · {platformLabel[item.platform]}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <Select
          aria-label="Runs on the map"
          value={runs}
          onValueChange={(value) => setRuns(value ?? "all")}
          options={[
            { value: "all", label: "All runs" },
            { value: "last", label: "Last run" },
            { value: "branch", label: "This branch" },
          ]}
          className="w-32"
        />
        <p className="ml-auto truncate text-xs text-muted tabular-nums">
          {plural(map.screens.length, "screen")} · {plural(map.runs, "run")}
        </p>
      </header>
      <div className="flex min-h-0 flex-1 border-t border-separator">
        <AppMapCanvas
          key={map.app}
          map={map}
          selectedId={selectedId}
          onSelect={onSelect}
          rightInset={0}
          topInset={48}
        >
          <Legend map={map} />
        </AppMapCanvas>
      </div>
    </section>
  );
}

// ---------- Screen ----------

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h3 className="flex items-baseline gap-1.5 text-sm font-semibold">
      {title}
      <span className="font-normal text-muted tabular-nums">{count}</span>
    </h3>
  );
}

/** The capture on show: a phone screen whole in its tile, a desktop page across the panel. */
function Capture({ map, screen, index }: { map: AppMap; screen: AppMapScreen; index: number }) {
  const total = screen.captures.length;
  const alt = `${screen.name}, capture ${index + 1} of ${total}`;
  return map.platform === "ios" ? (
    <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-separator bg-bg">
      <img
        src={screen.captures[index]}
        alt={alt}
        className="absolute top-3 left-1/2 h-[calc(100%-1.5rem)] w-auto -translate-x-1/2 rounded-[10px] border border-popup-border"
      />
    </div>
  ) : (
    <img
      src={screen.captures[index]}
      alt={alt}
      className="block w-full rounded-lg border border-separator"
    />
  );
}

function Row({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li className={cn("flex min-h-row items-center gap-2 rounded-md px-1.5", className)}>
      {children}
    </li>
  );
}

function ScreenPanel({
  map,
  screen,
  onSelect,
  onClose,
}: {
  map: AppMap;
  screen: AppMapScreen;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [capture, setCapture] = useState(0);
  const [direction, setDirection] = useState<"out" | "in">("out");
  const byId = new Map(map.screens.map((item) => [item.id, item]));
  const outgoing = map.transitions
    .filter((t) => t.from === screen.id)
    .map((t) => ({ screen: byId.get(t.to), count: t.count }));
  const incoming = map.transitions
    .filter((t) => t.to === screen.id)
    .map((t) => ({ screen: byId.get(t.from), count: t.count }));
  const shown = (direction === "out" ? outgoing : incoming).sort((a, b) => b.count - a.count);
  const failed = screen.tests.filter((test) => test.status === "failed").length;
  const area = map.areas.find((item) => item.id === screen.area)?.name;
  const total = screen.captures.length;

  return (
    <section
      aria-label="Screen"
      className={cn(
        "flex shrink-0 flex-col overflow-hidden rounded-lg border border-separator bg-panel",
        map.platform === "ios" ? "w-[380px]" : "w-[460px]",
      )}
    >
      <header className="flex h-10 shrink-0 items-center gap-2 pr-1.5 pl-pad">
        <AreaDot tone={toneOf(map, screen.area)} />
        <h2 className="min-w-0 truncate text-sm font-semibold" title={screen.name}>
          {screen.name}
        </h2>
        {failed ? (
          <Badge tone="error">{failed} failed</Badge>
        ) : (
          <Badge tone="success">Passed</Badge>
        )}
        <Toolbar aria-label="Screen actions" className="ml-auto">
          <Menu>
            <Tooltip content="More">
              <MenuTrigger render={<ToolbarButton aria-label="More screen actions" />}>
                <MoreIcon />
              </MenuTrigger>
            </Tooltip>
            <MenuContent align="end">
              <MenuItem value="similar">Find similar screens</MenuItem>
              <MenuItem value="figma">Compare with Figma</MenuItem>
              <MenuSeparator />
              <MenuItem value="link">Copy screen link</MenuItem>
              <MenuItem value="download">Download captures</MenuItem>
            </MenuContent>
          </Menu>
          <Tooltip content="Close">
            <ToolbarButton aria-label="Close screen" onClick={onClose}>
              <CloseIcon />
            </ToolbarButton>
          </Tooltip>
        </Toolbar>
      </header>
      <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-pad pb-pad">
        <section aria-label="Captures" className="grid gap-2">
          <Capture map={map} screen={screen} index={capture} />
          <div className="flex items-center gap-2">
            <p aria-live="polite" className="text-xs text-muted tabular-nums">
              <span className="text-fg">{capture + 1}</span> / {total}
            </p>
            <Toolbar aria-label="Captures" className="ml-auto">
              <Tooltip content="Previous capture">
                <ToolbarButton
                  aria-label="Previous capture"
                  disabled={capture === 0}
                  onClick={() => setCapture(capture - 1)}
                >
                  <ChevronLeftIcon />
                </ToolbarButton>
              </Tooltip>
              <Tooltip content="Next capture">
                <ToolbarButton
                  aria-label="Next capture"
                  disabled={capture === total - 1}
                  onClick={() => setCapture(capture + 1)}
                >
                  <ChevronRightIcon />
                </ToolbarButton>
              </Tooltip>
            </Toolbar>
          </div>
          {total > 1 ? (
            <ul aria-label="All captures" className="flex flex-wrap gap-1.5">
              {screen.captures.map((image, index) => (
                <li key={image}>
                  <button
                    type="button"
                    aria-label={`Capture ${index + 1}`}
                    aria-current={index === capture}
                    onClick={() => setCapture(index)}
                    className={cn(
                      "block overflow-hidden rounded-sm border border-separator aria-[current=true]:outline-2 aria-[current=true]:outline-focus aria-[current=true]:outline-solid",
                      map.platform === "ios" ? "h-14 w-7" : "h-9 w-14",
                      focusRing,
                    )}
                  >
                    <img src={image} alt="" className="size-full object-cover object-top" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <div className="grid gap-1">
          <p className="text-sm">{screen.description}</p>
          <p className="text-xs text-muted tabular-nums">
            {area} · {plural(screen.observations, "observation")} · {plural(total, "capture")}
          </p>
          <Button variant="secondary" className="mt-2 w-fit">
            <SearchIcon />
            Check screen
          </Button>
        </div>

        {screen.bugs.length ? (
          <section aria-label="Bugs" className="grid gap-1">
            <SectionTitle title="Bugs" count={screen.bugs.length} />
            <ul className="-mx-1.5 grid">
              {screen.bugs.map((bug) => (
                <Row key={bug.id} className="items-start py-1">
                  <span className="flex h-lh items-center">
                    <Badge tone={severityTone[bug.severity]} className="capitalize">
                      {bug.severity}
                    </Badge>
                  </span>
                  <span className="text-sm">{bug.title}</span>
                </Row>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-label="Transitions" className="grid gap-1">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle title="Transitions" count={outgoing.length + incoming.length} />
            <SegmentedControl
              aria-label="Direction"
              value={direction}
              onValueChange={(value) => setDirection(value === "in" ? "in" : "out")}
              options={[
                { value: "out", label: `Out ${outgoing.length}` },
                { value: "in", label: `In ${incoming.length}` },
              ]}
            />
          </div>
          {shown.length === 0 ? (
            <p className="py-1 text-sm text-muted">
              {direction === "out"
                ? "No run left this screen by a tap."
                : "No run reached this screen by a tap."}
            </p>
          ) : (
            <ul className="-mx-1.5 grid">
              {shown.map(({ screen: other, count }) =>
                other ? (
                  <li key={other.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(other.id)}
                      className={cn(
                        "flex h-row w-full items-center gap-2 rounded-md px-1.5 text-left text-sm hover:bg-hover",
                        focusRing,
                      )}
                    >
                      {direction === "out" ? (
                        <ArrowRightIcon className="shrink-0 text-muted" />
                      ) : (
                        <ArrowLeftIcon className="shrink-0 text-muted" />
                      )}
                      <AreaDot tone={toneOf(map, other.area)} />
                      <span className="min-w-0 flex-1 truncate" title={other.name}>
                        <span className="sr-only">{direction === "out" ? "To " : "From "}</span>
                        {other.name}
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        {count}×<span className="sr-only"> in the runs</span>
                      </span>
                    </button>
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </section>

        <section aria-label="Tests through this screen" className="grid gap-1">
          <SectionTitle title="Tests through this screen" count={screen.tests.length} />
          <ul className="-mx-1.5 grid">
            {screen.tests.map((test) => (
              <Row key={test.key}>
                <TestMark status={test.status} />
                <span className="min-w-0 truncate font-mono text-xs" title={test.title}>
                  {test.title}
                </span>
              </Row>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}

// ---------- Page ----------

/** The screen each app opens on: its first screen with a bug. */
const firstSelected: Record<string, string> = { Buddy: "budget-remaining", Origin: "transactions" };

function AppMapPage() {
  const [app, setApp] = useState("Buddy");
  const map = appMaps.find((item) => item.app === app) ?? (appMaps[0] as AppMap);
  const [selection, setSelection] = useState<Record<string, string | null>>({});
  const selectedId = app in selection ? (selection[app] ?? null) : (firstSelected[app] ?? null);
  const selected = map.screens.find((screen) => screen.id === selectedId);
  const select = (id: string | null) => setSelection((all) => ({ ...all, [app]: id }));

  return (
    <ScreenPage title="App map screen" testId="app-map-screen">
      <AirRail active="projects" />
      <MapPanel map={map} onMap={setApp} selectedId={selectedId} onSelect={select} />
      {selected ? (
        <ScreenPanel
          key={`${app}-${selected.id}`}
          map={map}
          screen={selected}
          onSelect={select}
          onClose={() => select(null)}
        />
      ) : null}
      <SideToolbar
        panel={{
          label: "Screen details",
          shown: Boolean(selected),
          onShownChange: (shown) =>
            select(shown ? (firstSelected[app] ?? map.screens[0]?.id ?? null) : null),
        }}
      />
    </ScreenPage>
  );
}
