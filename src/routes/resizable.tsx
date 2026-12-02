import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Resizable, ResizableHandle, ResizablePanel } from "@/ui/resizable";

export const Route = createFileRoute("/resizable")({ component: ResizablePage });

function Pane({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid h-full content-start gap-1 overflow-hidden p-3">
      <h3 className="text-xs font-medium text-muted">{title}</h3>
      <p className="truncate font-mono text-xs">{children}</p>
    </div>
  );
}

function ResizablePage() {
  return (
    <Page title="Resizable">
      <Section title="Splitters: drag the lines, or focus one and use the arrow keys">
        <div className="h-80 w-full overflow-hidden rounded-md border border-separator bg-bg">
          <Resizable autoSaveId="catalog-layout">
            <ResizablePanel id="sessions" defaultSize="200px" minSize="140px" maxSize="320px">
              <Pane title="Sessions">Fix discount rounding</Pane>
            </ResizablePanel>
            <ResizableHandle aria-label="Resize sessions" />
            <ResizablePanel id="main" minSize={30}>
              <Resizable orientation="vertical">
                <ResizablePanel id="editor" defaultSize={65} minSize={25}>
                  <Pane title="Discount.kt">val total = price * (1 - rate)</Pane>
                </ResizablePanel>
                <ResizableHandle aria-label="Resize terminal" />
                <ResizablePanel id="terminal" defaultSize={35} minSize={15} collapsible>
                  <Pane title="Terminal">./gradlew test</Pane>
                </ResizablePanel>
              </Resizable>
            </ResizablePanel>
            <ResizableHandle aria-label="Resize agent" />
            <ResizablePanel id="agent" defaultSize="280px" minSize="220px">
              <Pane title="Agent">Rounding now happens once, at the end.</Pane>
            </ResizablePanel>
          </Resizable>
        </div>
      </Section>
    </Page>
  );
}
