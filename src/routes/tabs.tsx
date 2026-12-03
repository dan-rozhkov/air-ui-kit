import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/ui/tabs";

export const Route = createFileRoute("/tabs")({ component: TabsPage });

function TabsPage() {
  return (
    <Page title="Tabs">
      <Section title="Session tabs: arrow keys move between them">
        <Tabs defaultValue="changes" className="w-full">
          <TabsList aria-label="Session">
            <TabsTab value="changes">Changes</TabsTab>
            <TabsTab value="context">Context</TabsTab>
            <TabsTab value="log">Log</TabsTab>
            <TabsTab value="cloud" disabled>
              Cloud
            </TabsTab>
          </TabsList>
          <TabsPanel value="changes" className="pt-3 text-muted">
            <span className="text-diff-added">+12</span>{" "}
            <span className="text-diff-removed">−9</span> in 3 files
          </TabsPanel>
          <TabsPanel value="context" className="pt-3 text-muted">
            6 files read, 3 tools used
          </TabsPanel>
          <TabsPanel value="log" className="pt-3 font-mono text-xs text-muted">
            ✓ CartControllerTest passed
          </TabsPanel>
        </Tabs>
      </Section>
      <Section title="Pill tabs: a task's sections">
        <Tabs defaultValue="asks" className="w-full">
          <TabsList variant="pill" aria-label="Task sections">
            <TabsTab value="asks">
              Asks <span className="ml-1.5 text-muted">1</span>
            </TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
            <TabsTab value="outcomes">Outcomes</TabsTab>
          </TabsList>
          <TabsPanel value="asks" className="pt-3 text-muted">
            Claude asked which rounding rule refunds follow
          </TabsPanel>
          <TabsPanel value="activity" className="pt-3 text-muted">
            Claude edited Discount.kt · 25 min ago
          </TabsPanel>
          <TabsPanel value="outcomes" className="pt-3 text-muted">
            PR #318 with the rounding fix
          </TabsPanel>
        </Tabs>
      </Section>
    </Page>
  );
}
