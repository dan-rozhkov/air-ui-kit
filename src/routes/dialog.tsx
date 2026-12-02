import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/ui/dialog";
import { Field, FieldGrid, Input } from "@/ui/input";

export const Route = createFileRoute("/dialog")({ component: DialogPage });

function DialogPage() {
  const [result, setResult] = useState("");
  return (
    <Page title="Dialog">
      <Section title="New session: Escape or Cancel closes, Start submits">
        <div className="grid gap-2">
          <Dialog
            onOpenChange={(open, details) => {
              if (!open)
                setResult(details.returnValue ? `Started: ${details.returnValue}` : "Cancelled");
            }}
          >
            <DialogTrigger render={<Button variant="primary" />}>New Session…</DialogTrigger>
            <DialogContent
              title="New Agent Session"
              description="The agent works in its own worktree, so your branch stays as it is."
            >
              <form method="dialog" className="grid gap-4">
                <FieldGrid>
                  <Field label="Name" inline>
                    <Input name="name" required defaultValue="Fix discount rounding" />
                  </Field>
                  <Field label="Branch" inline>
                    <Input name="branch" required defaultValue="fix/discount" />
                  </Field>
                </FieldGrid>
                <Checkbox defaultChecked>Run tests when done</Checkbox>
                <div className="flex justify-end gap-2 pt-2">
                  <DialogClose>Cancel</DialogClose>
                  <Button variant="primary" type="submit" value="Fix discount rounding">
                    Start
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
          <p className="text-xs text-muted" aria-live="polite">
            {result || "Not opened yet"}
          </p>
        </div>
      </Section>
    </Page>
  );
}
