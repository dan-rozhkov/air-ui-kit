import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { projectFiles, sessions } from "@/catalog/project";
import { Page, Section } from "@/catalog/section";
import { Tree } from "@/ui/tree";

export const Route = createFileRoute("/tree")({ component: TreePage });

function TreePage() {
  const [opened, setOpened] = useState("");
  return (
    <Page title="Tree">
      <Section title="Project files: arrow keys move and expand, Enter opens">
        <div className="grid w-full gap-2">
          <Tree
            aria-label="Project files"
            items={projectFiles}
            defaultExpanded={["src", "src/cart"]}
            defaultValue="src/cart/Discount.kt"
            onAction={setOpened}
            className="w-72"
          />
          <p className="text-xs text-muted" aria-live="polite">
            {opened ? `Opened ${opened}` : "Press Enter or double-press a file to open it"}
          </p>
        </div>
      </Section>
      <Section title="Agent sessions by project, with their branches">
        <Tree
          aria-label="Sessions"
          items={sessions}
          defaultExpanded={["shop-api", "web-shop"]}
          defaultValue="s-discount"
          className="w-80"
        />
      </Section>
    </Page>
  );
}
