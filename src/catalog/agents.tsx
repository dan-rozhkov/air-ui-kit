import { ClaudeLogo, CodexLogo, GeminiLogo, JunieLogo } from "@/ui/agent-icons";
import { cn } from "@/ui/cn";

// Agents are the kit's coding agents; logos stay one colour on a tinted square.
export const agents = {
  Claude: { icon: <ClaudeLogo />, hue: "text-chart-2 bg-chart-2/15" },
  Codex: { icon: <CodexLogo />, hue: "text-fg bg-hover" },
  Junie: { icon: <JunieLogo />, hue: "text-chart-5 bg-chart-5/15" },
  Gemini: { icon: <GeminiLogo />, hue: "text-chart-1 bg-chart-1/15" },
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
