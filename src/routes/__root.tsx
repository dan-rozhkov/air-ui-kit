import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { type Density, useTheme } from "@/theme";
import { cn, focusRing } from "@/ui/cn";
import { MoonIcon, SidebarIcon, SunIcon } from "@/ui/icons";
import { DisplayText } from "@/ui/display-text";
import { screens, useFrame } from "@/catalog/screen";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Layout,
});

const pages = [
  { to: "/", label: "Tokens" },
  { to: "/button", label: "Button" },
  { to: "/checkbox", label: "Checkbox" },
  { to: "/input", label: "Input" },
  { to: "/select", label: "Select" },
  { to: "/menu", label: "Menu" },
  { to: "/tabs", label: "Tabs" },
  { to: "/tree", label: "Tree" },
  { to: "/resizable", label: "Resizable" },
  { to: "/toolbar", label: "Toolbar" },
  { to: "/textarea", label: "Textarea" },
  { to: "/prompt", label: "Prompt" },
  { to: "/command", label: "Command" },
  { to: "/dialog", label: "Dialog" },
  { to: "/timeline", label: "Timeline" },
  { to: "/avatar", label: "Avatar" },
  { to: "/badge", label: "Badge" },
  { to: "/invite", label: "People picker" },
  { to: "/toast", label: "Toast" },
  { to: "/switch", label: "Switch" },
  { to: "/meter", label: "Meter" },
  { to: "/accordion", label: "Accordion" },
  { to: "/alert-dialog", label: "Alert dialog" },
  { to: "/segmented", label: "Segmented control" },
  { to: "/diff", label: "Diff" },
  { to: "/table", label: "Table" },
  { to: "/tasks", label: "Task list" },
  { to: "/terminal", label: "Terminal" },
  { to: "/permission", label: "Permission request" },
  { to: "/banner", label: "Banner" },
  { to: "/code", label: "Code block" },
  { to: "/radio", label: "Radio group" },
  { to: "/env", label: "Variables editor" },
  { to: "/progress", label: "Progress" },
  { to: "/chart", label: "Chart" },
  { to: "/status", label: "Status icon" },
  { to: "/gantt", label: "Gantt" },
  { to: "/review-card", label: "Review card" },
  { to: "/chip", label: "Chip" },
  { to: "/chip-picker", label: "Chip picker" },
  { to: "/step-flow", label: "Step flow" },
  { to: "/workflow-canvas", label: "Workflow canvas" },
] as const;

const navGroups = [
  { label: "Components", links: pages },
  { label: "Screens", links: screens },
] as const;

const narrowQuery = "(max-width: 767.98px)";

/** A phone-sized window: the page list opens over the page instead of beside it. */
function useNarrow() {
  return useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(narrowQuery);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => matchMedia(narrowQuery).matches,
  );
}

/** The page list over a narrow page: closed until opened, kept apart from the wide sidebar's choice. */
const useDrawer = create<{ open: boolean; setOpen: (open: boolean) => void }>()(
  persist((set) => ({ open: false, setOpen: (open) => set({ open }) }), { name: "air-ui-drawer" }),
);

function DensitySwitch({ className }: { className?: string }) {
  const { density, setDensity } = useTheme();
  return (
    <fieldset
      className={cn(
        "flex h-7 min-w-0 shrink-0 items-center rounded-md border border-border p-px",
        className,
      )}
    >
      <legend className="sr-only">Density</legend>
      {(["compact", "comfortable"] as Density[]).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={density === value}
          onClick={() => setDensity(value)}
          className={cn(
            "h-full rounded-sm px-2 text-xs text-muted hover:text-fg aria-pressed:bg-selection aria-pressed:text-fg",
            focusRing,
          )}
        >
          {value === "compact" ? "Compact" : "Comfortable"}
        </button>
      ))}
    </fieldset>
  );
}

// The shell stays free of ui-sdk so every page pays only for its own components.
function Layout() {
  const { theme, toggle, sidebar, setSidebar } = useTheme();
  const drawer = useDrawer();
  const narrow = useNarrow();
  const frame = useFrame();
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const shown = narrow ? drawer.open : sidebar;
  const setShown = narrow ? drawer.setOpen : setSidebar;

  // The list scrolls by itself, so bring the open page's link into view when it appears.
  useEffect(() => {
    if (frame || !shown) return;
    navRef.current
      ?.querySelector('[data-status="active"]')
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [frame, shown]);

  // Over the page, Escape closes the list, wherever the focus is.
  useEffect(() => {
    if (frame || !narrow || !shown) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setShown(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [frame, narrow, shown, setShown]);

  // A screen opened alone (in the catalog's iframe or a tab of its own) gets no catalog around it.
  if (frame) return <Outlet />;

  return (
    <div
      className={cn(
        "grid min-h-dvh grid-rows-[40px_1fr] bg-bg",
        shown && !narrow ? "grid-cols-[200px_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]",
      )}
    >
      <header className="sticky top-0 z-20 col-span-full flex items-center gap-3 border-b border-separator bg-panel pr-4 pl-2 whitespace-nowrap max-md:gap-2 max-md:pr-2">
        <button
          ref={toggleRef}
          type="button"
          aria-label="Components sidebar"
          aria-expanded={shown}
          aria-controls="catalog-nav"
          title={shown ? "Hide sidebar" : "Show sidebar"}
          onClick={() => setShown(!shown)}
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-md hover:bg-hover",
            focusRing,
          )}
        >
          <SidebarIcon />
        </button>
        <DisplayText className="text-sm font-semibold">Air UI Kit</DisplayText>
        <span className="min-w-0 truncate text-xs text-muted">
          <span className="max-lg:hidden">Int UI tokens · Vercel UI SDK · </span>
          concept, not affiliated<span className="max-md:hidden"> with JetBrains</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-3">
          {narrow ? null : <DensitySwitch />}
          <button
            type="button"
            aria-label="Toggle theme"
            title={theme === "dark" ? "Light theme" : "Dark theme"}
            onClick={toggle}
            className={cn("grid size-7 place-items-center rounded-md hover:bg-hover", focusRing)}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </span>
      </header>
      {shown && narrow ? (
        <div
          aria-hidden="true"
          onClick={() => setShown(false)}
          className="fixed inset-0 z-10 bg-black/40"
        />
      ) : null}
      {shown ? (
        <nav
          ref={navRef}
          id="catalog-nav"
          aria-label="Components"
          className={cn(
            "z-10 grid content-start gap-4 overflow-y-auto overscroll-contain border-r border-separator bg-panel p-2",
            narrow
              ? "fixed top-10 bottom-0 left-0 w-60 shadow-2xl"
              : "sticky top-10 h-[calc(100dvh-40px)]",
          )}
        >
          {narrow ? <DensitySwitch className="mx-2 mt-1 w-fit" /> : null}
          {navGroups.map((group) => (
            <section
              key={group.label}
              aria-labelledby={`nav-${group.label}`}
              className="grid gap-1"
            >
              <h2
                id={`nav-${group.label}`}
                className="flex h-row items-center px-2 text-xs font-medium text-muted"
              >
                {group.label}
              </h2>
              <ul className="grid gap-0.5">
                {group.links.map((p) => (
                  <li key={p.to}>
                    <Link
                      to={p.to}
                      activeOptions={{ exact: true }}
                      // Over the page, the list has done its job once a page is picked.
                      onClick={() => {
                        if (narrow) setShown(false);
                      }}
                      className={cn(
                        "flex h-row items-center rounded-sm px-2 text-sm hover:bg-hover data-[status=active]:bg-selection",
                        focusRing,
                      )}
                    >
                      {p.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      ) : null}
      {/* Its own stacking context keeps a page's layers under the header; a linked section stops below it. */}
      {/* Under the open list the page takes no focus, so Tab stays in the list. */}
      <main
        inert={narrow && shown && !frame}
        className="isolate overflow-auto p-6 max-md:p-4 [&_section[id]]:scroll-mt-16"
      >
        <Outlet />
      </main>
    </div>
  );
}
