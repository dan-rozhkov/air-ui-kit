import { useLocation, useRouter } from "@tanstack/react-router";
import {
  Children,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn, focusRing } from "@/ui/cn";
import { DisplayText } from "@/ui/display-text";

/** Whole screens put together from the components, in the catalog's order. */
export const screens = [
  { to: "/new-task", label: "New task screen" },
  { to: "/inbox", label: "Inbox screen" },
  { to: "/chat", label: "Agent chat screen" },
  { to: "/schedule", label: "Task timeline screen" },
  { to: "/review", label: "Review screen" },
  { to: "/code-review", label: "Code review screen" },
  { to: "/pull-request", label: "Pull request screen" },
  { to: "/app-map", label: "App map screen" },
  { to: "/journey", label: "Journey review screen" },
  { to: "/overview", label: "Project overview screen" },
  { to: "/routines", label: "Routine screen" },
  { to: "/routine-draft", label: "Routine draft screen" },
  { to: "/usage", label: "Usage screen" },
  { to: "/workflows", label: "Workflow screen" },
] as const;

export type ScreenPath = (typeof screens)[number]["to"];

/**
 * Props for a link from one screen to another. A screen open alone goes to the next
 * screen alone, inside the app. A screen in the catalog's iframe opens the catalog page
 * of the next screen, so the title and the sidebar follow.
 */
export function useScreenLink() {
  const router = useRouter();
  return (to: ScreenPath): ComponentProps<"a"> => {
    if (window.self !== window.top) return { href: to, target: "_top" };
    const href = `${to}?frame=1`;
    return {
      href,
      onClick: (event: MouseEvent) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        void router.navigate({ href });
      },
    };
  };
}

/** Opens another screen from code, like a link would: for a sent form, not for a click on a link. */
export function useOpenScreen() {
  const router = useRouter();
  return (to: ScreenPath) => {
    if (window.self !== window.top) window.top?.location.assign(to);
    else void router.navigate({ href: `${to}?frame=1` });
  };
}

/**
 * A link to another screen, styled by the caller. It also works as a `render` element
 * for a toolbar button: the part's own click handler runs before the navigation.
 */
export function ScreenLink({
  to,
  children,
  onClick,
  ...props
}: { to: ScreenPath } & ComponentProps<"a">) {
  const link = useScreenLink()(to);
  return (
    <a
      {...props}
      href={link.href}
      target={link.target}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) link.onClick?.(event);
      }}
    >
      {children}
    </a>
  );
}

/** `?frame=1` shows a screen alone, without the catalog around it. */
export function useFrame() {
  const search: Record<string, unknown> = useLocation({ select: (l) => l.search });
  return "frame" in search;
}

/**
 * A whole screen. In the catalog it sits in an iframe sized to the screen, so it runs
 * like its own window, scaled down as a whole when the page is narrower than the window;
 * with `?frame=1` the screen alone fills the page.
 *
 * The first child is the rail. Alone, the rest is the page's `main` under a hidden `h1`,
 * so a screen starts its own headings at `h2`; in the iframe the catalog page has both.
 */
export function ScreenPage({
  title,
  testId,
  width = 1480,
  height = 920,
  ownHeading = false,
  children,
}: {
  title: string;
  testId: string;
  width?: number;
  height?: number;
  /** The screen shows an `h1` itself, so the frame adds no hidden one. */
  ownHeading?: boolean;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);
  const frame = useFrame();
  const pathname = useLocation({ select: (l) => l.pathname });
  if (frame) {
    const name = title.replace(/ screen$/, "");
    const embedded = window.self !== window.top;
    const [rail, ...panels] = Children.toArray(children);
    return (
      <div
        data-testid={testId}
        className="flex h-dvh w-full min-w-0 gap-2 overflow-hidden bg-bg p-2"
      >
        {rail}
        {embedded ? (
          panels
        ) : (
          <main aria-label={name} className="contents">
            {ownHeading ? null : <h1 className="sr-only">{name}</h1>}
            {panels}
          </main>
        )}
      </div>
    );
  }
  const src = `${pathname}?frame=1`;
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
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
      <div ref={box} style={{ height: height * scale }} className="min-w-0 overflow-hidden">
        <iframe
          src={src}
          title={title}
          width={width}
          height={height}
          style={{ transform: `scale(${scale})` }}
          className="block shrink-0 origin-top-left rounded-lg border-0 bg-bg"
        />
      </div>
    </div>
  );
}
