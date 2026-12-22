import { changedFiles } from "@/catalog/changes";
import { ClaudeLogo, CodexLogo, GeminiLogo } from "@/ui/agent-icons";
import type { Task, TaskStatus } from "@/ui/task-list";

// What the New task and Agent chat screens share: the models, the permission modes and
// the tasks in shop-api, so the same task reads the same on both.

export const claudeModels = ["Opus 5.5", "Sonnet 5.5", "Haiku 5.5"] as const;
export const permissionModes = ["Plan", "Ask Permission", "Auto-Edit", "Full Access"] as const;

/** Lines the rounding fix adds and removes. */
export const roundingTotals = changedFiles.reduce(
  (sum, f) => ({ added: sum.added + f.added, removed: sum.removed + f.removed }),
  { added: 0, removed: 0 },
);

/** The tasks in shop-api, with the rounding fix where its session stands. */
export function shopApiTasks(rounding: TaskStatus = "input"): Task[] {
  return [
    {
      value: "rounding",
      title: "Fix discount rounding",
      status: rounding,
      icon: <ClaudeLogo />,
      meta: `air/fix-discount-rounding · +${roundingTotals.added} −${roundingTotals.removed}`,
    },
    {
      value: "orders",
      title: "Paginate the orders endpoint",
      status: "done",
      icon: <CodexLogo />,
      meta: "Review required · +128 −14",
    },
    {
      value: "ktor",
      title: "Upgrade Ktor to 3.2",
      status: "input",
      icon: <CodexLogo />,
      meta: "air/upgrade-ktor · 12m",
    },
    {
      value: "cart-docs",
      title: "Document the cart API",
      status: "done",
      icon: <GeminiLogo />,
      meta: "Review required",
    },
  ];
}
