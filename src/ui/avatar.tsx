import { Avatar as SdkAvatar, AvatarFallback, AvatarImage } from "@ui-sdk/react/avatar";
import { cn } from "./cn";

// Int UI avatars: a round photo, or initials on a colour picked from the name.
const palette = [
  "bg-(--avatar-1)",
  "bg-(--avatar-2)",
  "bg-(--avatar-3)",
  "bg-(--avatar-4)",
  "bg-(--avatar-5)",
  "bg-(--avatar-6)",
];

function hash(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")
  ).toUpperCase();
}

// Initials are part of the picture, not a type size: they take 42% of the circle at any size.
const sizes = {
  sm: "size-5",
  md: "size-6",
  lg: "size-8",
};

type AvatarProps = {
  name: string;
  src?: string;
  size?: keyof typeof sizes;
  className?: string;
};

/** A person or a bot. Without a photo it shows their initials. */
export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  return (
    <SdkAvatar
      title={name}
      className={cn(
        "@container relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold text-white select-none",
        sizes[size],
        palette[hash(name) % palette.length],
        className,
      )}
    >
      {src ? <AvatarImage src={src} alt={name} className="size-full object-cover" /> : null}
      <AvatarFallback aria-label={name} className="text-[42cqw] leading-none">
        {initials(name)}
      </AvatarFallback>
    </SdkAvatar>
  );
}

/** Overlapping avatars with a "+N" for the rest, like a task's participants. */
export function AvatarGroup({
  names,
  max = 4,
  size = "md",
}: {
  names: string[];
  max?: number;
  size?: keyof typeof sizes;
}) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <ul className="flex items-center -space-x-0.5" aria-label={names.join(", ")}>
      {shown.map((name, index) => (
        <li key={name} className="relative flex" style={{ zIndex: shown.length - index }}>
          <Avatar name={name} size={size} className="ring-2 ring-panel" />
        </li>
      ))}
      {rest > 0 ? (
        <li
          className={cn(
            "@container relative inline-grid shrink-0 place-items-center rounded-full bg-hover leading-none font-medium text-muted ring-2 ring-panel",
            sizes[size],
          )}
        >
          <span className="text-[42cqw]">+{rest}</span>
        </li>
      ) : null}
    </ul>
  );
}
