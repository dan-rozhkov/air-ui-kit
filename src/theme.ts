import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "dark" | "light";
/** default: the IDE's 28px controls. comfortable: roomier, for agent and chat screens. */
export type Density = "default" | "comfortable";

type ThemeState = {
  theme: Theme;
  density: Density;
  toggle: () => void;
  setDensity: (density: Density) => void;
};

/** Dark is the Air default. Both choices are kept in localStorage and set on <html>. */
export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      density: "default",
      toggle: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),
      setDensity: (density) => set({ density }),
    }),
    { name: "air-ui-theme" },
  ),
);

function apply({ theme, density }: Pick<ThemeState, "theme" | "density">) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.density = density;
}

useTheme.subscribe(apply);
apply(useTheme.getState());
