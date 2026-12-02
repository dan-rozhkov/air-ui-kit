import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "dark" | "light";

type ThemeState = { theme: Theme; toggle: () => void };

/** Dark is the Air default. The choice is kept in localStorage and set on <html data-theme>. */
export const useTheme = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      toggle: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),
    }),
    { name: "air-ui-theme" },
  ),
);

useTheme.subscribe((s) => (document.documentElement.dataset.theme = s.theme));
document.documentElement.dataset.theme = useTheme.getState().theme;
