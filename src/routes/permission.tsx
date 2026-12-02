import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { ClaudeLogo, CodexLogo } from "@/ui/agent-icons";
import { PermissionRequest } from "@/ui/permission";

export const Route = createFileRoute("/permission")({ component: PermissionPage });

function PermissionPage() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <Page title="Permission request">
      <Section title="The agent waits in the chat until you answer">
        <div className="grid w-full max-w-xl gap-4">
          <PermissionRequest
            agent="Claude Agent"
            agentIcon={<ClaudeLogo />}
            title="run a command"
            detail="rm -rf node_modules && npm ci"
            where="In the Git Worktree fix/discount · Mode: Ask Permission"
            alwaysScope="npm in this task"
            onDecision={(d) => setLog((l) => [...l, `Claude Agent: ${d}`])}
          />
          <PermissionRequest
            agent="Codex"
            agentIcon={<CodexLogo />}
            title="reach the network"
            detail={
              'curl -sS -X POST https://hooks.shop.dev/air/notify \\\n  -H "Authorization: ApiKey $AIR_TOKEN" \\\n  -d \'{"task":"Upgrade Ktor","status":"done"}\''
            }
            where="In the Docker environment shop-api · Mode: Agent"
            onDecision={(d) => setLog((l) => [...l, `Codex: ${d}`])}
          />
          <p className="text-xs text-muted" aria-live="polite">
            {log.length ? log.join(" · ") : "No answers yet"}
          </p>
        </div>
      </Section>
    </Page>
  );
}
