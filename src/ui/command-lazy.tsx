import { cloneElement, lazy, Suspense, useEffect, useState } from "react";
import type { CommandPaletteProps } from "./command";

const load = () => import("./command");
const Palette = lazy(() => load().then((m) => ({ default: m.CommandPalette })));

/** Whether a keydown matches a shortcut like "mod+k": mod is Command on Apple, Control elsewhere. */
function matches(event: KeyboardEvent, shortcut: string) {
  const keys = shortcut.toLowerCase().split("+");
  const key = keys.pop();
  const apple = /mac|iphone|ipad/i.test(navigator.platform);
  const mod = keys.includes("mod");
  return (
    event.key.toLowerCase() === key &&
    (mod ? (apple ? event.metaKey : event.ctrlKey) : true) &&
    event.shiftKey === keys.includes("shift") &&
    event.altKey === keys.includes("alt")
  );
}

/**
 * The command palette without its weight on page load: the trigger renders at
 * once, the palette's code starts loading on hover or focus and opens on a
 * press or the shortcut.
 */
export function LazyCommandPalette(props: CommandPaletteProps) {
  const [mounted, setMounted] = useState(false);
  const [openOnMount, setOpenOnMount] = useState(false);
  const { trigger, shortcut } = props;

  useEffect(() => {
    if (mounted || !shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if (!matches(event, shortcut)) return;
      event.preventDefault();
      setOpenOnMount(true);
      setMounted(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mounted, shortcut]);

  const placeholder = cloneElement(trigger as React.ReactElement<Record<string, unknown>>, {
    onPointerEnter: load,
    onFocus: load,
    onClick: () => {
      setOpenOnMount(true);
      setMounted(true);
    },
  });

  if (!mounted) return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <Palette {...props} defaultOpen={openOnMount} />
    </Suspense>
  );
}
