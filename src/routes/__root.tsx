import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { useTheme } from "@/theme";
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
] as const;

// The shell stays free of ui-sdk so every page pays only for its own components.
function Layout() {
  const { theme, toggle } = useTheme();
  return (
    <div className="grid min-h-dvh grid-cols-[200px_1fr] grid-rows-[40px_1fr] bg-bg">
      <header className="col-span-2 flex items-center gap-3 border-b border-separator bg-panel px-4">
        <span className="text-sm font-semibold">Air UI Kit</span>
        <span className="text-xs text-muted">
          Int UI tokens · Vercel UI SDK · concept, not affiliated with JetBrains
        </span>
        <button
          type="button"
          aria-label="Toggle theme"
          title={theme === "dark" ? "Light theme" : "Dark theme"}
          onClick={toggle}
          className={cn(
            "ml-auto grid size-7 place-items-center rounded-md hover:bg-hover",
            focusRing,
          )}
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
                  "flex h-6 items-center rounded-sm px-2 text-sm hover:bg-hover data-[status=active]:bg-selection",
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
