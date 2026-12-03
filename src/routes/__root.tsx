import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { type Density, useTheme } from "@/theme";
import { cn, focusRing } from "@/ui/cn";
import { MoonIcon, SunIcon } from "@/ui/icons";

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
] as const;

// The shell stays free of ui-sdk so every page pays only for its own components.
function Layout() {
  const { theme, toggle, density, setDensity } = useTheme();
  return (
    <div className="grid min-h-dvh grid-cols-[200px_1fr] grid-rows-[40px_1fr] bg-bg">
      <header className="col-span-2 flex items-center gap-3 border-b border-separator bg-panel px-4">
        <span className="text-sm font-semibold">Air UI Kit</span>
        <span className="text-xs text-muted">
          Int UI tokens · Vercel UI SDK · concept, not affiliated with JetBrains
        </span>
        <fieldset className="ml-auto flex h-7 min-w-0 items-center rounded-md border border-border p-0.5">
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
        <button
          type="button"
          aria-label="Toggle theme"
          title={theme === "dark" ? "Light theme" : "Dark theme"}
          onClick={toggle}
          className={cn("grid size-7 place-items-center rounded-md hover:bg-hover", focusRing)}
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>
      <nav aria-label="Components" className="border-r border-separator bg-panel p-2">
        <ul className="grid gap-0.5">
          {pages.map((p) => (
            <li key={p.to}>
              <Link
                to={p.to}
                activeOptions={{ exact: true }}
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
      </nav>
      <main className="overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
