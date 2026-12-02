import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from "@/ui/alert-dialog";
import { Button } from "@/ui/button";

export const Route = createFileRoute("/alert-dialog")({ component: AlertDialogPage });

function AlertDialogPage() {
  const [result, setResult] = useState("");
  return (
    <Page title="Alert dialog">
      <Section title="Remove a member: Escape or Cancel keeps them">
        <div className="grid gap-2">
          <AlertDialog
            onOpenChange={(open, details) => {
              if (!open)
                setResult(
                  details.returnValue === "confirm" ? "Removed Tomás Rey" : "Kept Tomás Rey",
                );
            }}
          >
            <AlertDialogTrigger render={<Button />}>Remove Tomás Rey…</AlertDialogTrigger>
            <AlertDialogContent
              title="Remove Tomás Rey from shop-api?"
              description="Their running tasks keep going. They lose access to the project's environments and secrets."
              confirmLabel="Remove"
              destructive
            />
          </AlertDialog>
          <p className="text-xs text-muted" aria-live="polite">
            {result || "Not opened yet"}
          </p>
        </div>
      </Section>
    </Page>
  );
}
