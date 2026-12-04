import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "dark" | "light";
/** compact: the IDE's 28px controls. comfortable: roomier, for agent and chat screens. */
export type Density = "compact" | "comfortable";

type ThemeState = {
  theme: Theme;
  density: Density;
  /** The catalog's component list; hide it to see a whole screen. */
  sidebar: boolean;
  toggle: () => void;
  setDensity: (density: Density) => void;
  setSidebar: (sidebar: boolean) => void;
};

/** Dark is the Air default. Both choices are kept in localStorage and set on <html>. */
export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      density: "compact",
      sidebar: true,
      toggle: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),
      setDensity: (density) => set({ density }),
      setSidebar: (sidebar) => set({ sidebar }),
    }),
    {
      name: "air-ui-theme",
      version: 1,
      // Version 0 called the 28px density "default".
      migrate: (saved, version) => {
        const state = saved as Omit<Partial<ThemeState>, "density"> & { density?: string };
        if (version < 1 && state.density === "default") state.density = "compact";
        return state as ThemeState;
      },
    },
  ),
);

function apply({ theme, density }: Pick<ThemeState, "theme" | "density">) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.density = density;
}

useTheme.subscribe(apply);
// Another document of the site changed the theme or density: a screen in the catalog's
// iframe, or the catalog around it, or another tab. Pick that up here too.
window.addEventListener("storage", (event) => {
  if (event.key === useTheme.persist.getOptions().name) void useTheme.persist.rehydrate();
});
apply(useTheme.getState());
