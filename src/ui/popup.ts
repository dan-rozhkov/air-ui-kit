import { cn } from "./cn";

// Popup list shared by Select and Menu: Popup.borderColor, 8px radius, 24px rows.
export const popupContent = cn(
  "z-50 min-w-(--anchor-width) max-h-(--available-height) overflow-y-auto rounded-lg border border-popup-border bg-surface p-1 text-sm text-fg shadow-lg outline-none",
  "origin-(--transform-origin) transition-[opacity,scale] duration-100",
  "data-starting-style:scale-98 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none",
);

export const popupItem = cn(
  "flex h-row cursor-default items-center gap-2 rounded-sm px-2.5 outline-none select-none",
  "data-highlighted:bg-selection data-disabled:text-disabled",
);
