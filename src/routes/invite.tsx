import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { people } from "@/catalog/team";
import { Button } from "@/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/ui/dialog";
import { Field } from "@/ui/input";
import { PeoplePicker } from "@/ui/people-picker";
import { Select } from "@/ui/select";

export const Route = createFileRoute("/invite")({ component: InvitePage });

const roles = [
  { value: "member", label: "Member" },
  { value: "admin", label: "Admin" },
];

function InvitePage() {
  const [result, setResult] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <Page title="People picker">
      <Section title="Type a name or an email, Backspace removes the last person">
        <Field label="People" className="w-full max-w-md">
          <PeoplePicker
            aria-label="People"
            people={people}
            defaultValue={["tomas"]}
            placeholder="Name or email"
          />
        </Field>
      </Section>
      <Section title="Invite Members dialog">
        <div className="grid gap-2">
          <Dialog
            onOpenChange={(open, details) => {
              if (!open)
                setResult(
                  details.returnValue === "invite" ? `Invited ${chosen.length}` : "Cancelled",
                );
            }}
          >
            <DialogTrigger render={<Button variant="primary" />}>Invite Members…</DialogTrigger>
            <DialogContent
              title="Invite Members to shop-api"
              footer={
                <>
                  <DialogClose>Cancel</DialogClose>
                  <DialogClose variant="primary" value="invite" disabled={chosen.length === 0}>
                    Invite
                  </DialogClose>
                </>
              }
            >
              <Field label="People">
                <PeoplePicker
                  aria-label="People to invite"
                  people={people}
                  onValueChange={setChosen}
                  placeholder="Name, email or group"
                />
              </Field>
              <Field label="Role">
                <Select aria-label="Role" options={roles} defaultValue="member" />
              </Field>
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
