import { useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn, focusRing } from "@/ui/cn";
import { DisplayText } from "@/ui/display-text";

/** `?frame=1` shows a screen alone, without the catalog around it. */
export function useFrame() {
  const search: Record<string, unknown> = useLocation({ select: (l) => l.search });
  return "frame" in search;
}

/**
 * A whole screen. In the catalog it sits in an iframe sized to the screen, so it runs
 * like its own window; with `?frame=1` the screen alone fills the page.
 */
export function ScreenPage({
  title,
  testId,
  height = 920,
  children,
}: {
  title: string;
  testId: string;
  height?: number;
  children: ReactNode;
}) {
  const frame = useFrame();
  const pathname = useLocation({ select: (l) => l.pathname });
  if (frame) {
    return (
      <div
        data-testid={testId}
        style={{ minHeight: height }}
        className="flex h-dvh w-full min-w-[1480px] gap-2 bg-bg p-2"
      >
        {children}
      </div>
    );
  }
  const src = `${pathname}?frame=1`;
  return (
    <div className="grid gap-4">
      <div className="flex items-baseline gap-3">
        <h1 className="text-lg font-semibold">
          <DisplayText>{title}</DisplayText>
        </h1>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className={cn("rounded-sm text-sm text-muted hover:text-fg", focusRing)}
        >
          Open in new tab
        </a>
      </div>
      <div className="overflow-x-auto">
        <iframe
          src={src}
          title={title}
          width={1480}
          height={height}
          className="block shrink-0 rounded-lg border-0 bg-bg"
        />
      </div>
    </div>
  );
}
