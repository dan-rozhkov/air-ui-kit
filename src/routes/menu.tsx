import { createFileRoute } from "@tanstack/react-router";
import { Page, Section } from "@/catalog/section";
import { Button } from "@/ui/button";
import { MoreIcon } from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/ui/menu";

export const Route = createFileRoute("/menu")({ component: MenuPage });

function MenuPage() {
  return (
    <Page title="Menu">
      <Section title="Session actions">
        <Menu>
          <MenuTrigger render={<Button variant="ghost" icon aria-label="Session actions" />}>
            <MoreIcon />
          </MenuTrigger>
          <MenuContent>
            <MenuItem value="rename" shortcut="shift+f6">
              Rename session
            </MenuItem>
            <MenuItem value="diff" shortcut="mod+d">
              Show diff
            </MenuItem>
            <MenuItem value="worktree">Open in worktree</MenuItem>
            <MenuSeparator />
            <MenuItem value="delete" disabled>
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </Section>
    </Page>
  );
}
