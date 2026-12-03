import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { cn } from "@/ui/cn";

// Agents are the kit's coding agents: each logo in the text colour on a quiet circle,
// white in dark and dark in light, so no agent reads as a status.
export const agents = {
  Claude: { icon: <ClaudeLogo />, hue: "text-fg bg-hover" },
  Codex: { icon: <CodexLogo />, hue: "text-fg bg-hover" },
  Junie: { icon: <JunieLogo />, hue: "text-fg bg-hover" },
  Gemini: { icon: <GeminiLogo />, hue: "text-fg bg-hover" },
} as const;
export type AgentName = keyof typeof agents;

/** An agent: its logo on a tinted circle, the size of a small avatar. */
export function AgentMark({ name, className }: { name: AgentName; className?: string }) {
  const agent = agents[name];
  return (
    <span
      title={name}
      className={cn(
        "inline-grid size-5 shrink-0 place-items-center rounded-full [&_svg]:size-3",
        agent.hue,
        className,
      )}
    >
      {agent.icon}
    </span>
  );
}
