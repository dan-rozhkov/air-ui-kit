import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});

test("tokens page renders in the dark theme by default", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Tokens" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("theme toggle switches to light and survives a reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("sidebar opens every component page", async ({ page }) => {
  await page.goto("/");
  for (const name of [
    "Button",
    "Checkbox",
    "Input",
    "Select",
    "Menu",
    "Tabs",
    "Tree",
    "Resizable",
    "Toolbar",
    "Textarea",
    "Prompt",
    "Command",
    "Dialog",
    "Timeline",
    "Avatar",
    "Badge",
    "People picker",
    "Toast",
    "Switch",
    "Meter",
    "Accordion",
    "Alert dialog",
    "Segmented control",
  ]) {
    await page.getByRole("navigation").getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  }
});

test("tabs follow the arrow keys", async ({ page }) => {
  await page.goto("/tabs");
  await page.getByRole("tab", { name: "Changes" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Context" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("6 files read");
});

test("select picks an agent", async ({ page }) => {
  await page.goto("/select");
  await page.getByRole("combobox", { name: "Agent" }).click();
  await page.getByRole("option", { name: "Codex" }).click();
  await expect(page.getByRole("combobox", { name: "Agent" })).toContainText("Codex");
});

test("menu opens from the keyboard and closes on Escape", async ({ page }) => {
  await page.goto("/menu");
  await page.getByRole("button", { name: "Session actions" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: /Rename session/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
});

test("icon button tooltip describes the action", async ({ page }) => {
  await page.goto("/button");
  await page.getByRole("button", { name: "Settings" }).hover();
  await expect(page.getByRole("tooltip")).toContainText("Settings");
});

test("tree opens a folder with the arrow keys and runs a file", async ({ page }) => {
  await page.goto("/tree");
  const tree = page.getByRole("tree", { name: "Project files" });
  await tree.getByRole("treeitem", { name: "Discount.kt" }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(tree.getByRole("treeitem", { name: "Order.kt" })).toBeVisible();
  await tree.getByRole("treeitem", { name: "Order.kt" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Opened src/orders/Order.kt")).toBeVisible();
});

test("splitter moves with the arrow keys", async ({ page }) => {
  await page.goto("/resizable");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const handle = page.getByRole("separator", { name: "Resize sessions" });
  const before = Number(await handle.getAttribute("aria-valuenow"));
  await handle.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => Number(await handle.getAttribute("aria-valuenow")))
    .toBeGreaterThan(before);
});

test("toolbar takes one tab stop and arrows move inside", async ({ page }) => {
  await page.goto("/toolbar");
  const toolbar = page.getByRole("toolbar", { name: "Sessions actions" });
  await toolbar.getByRole("button", { name: "New session" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(toolbar.getByRole("button", { name: "Refresh" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Refresh", { exact: true }).last()).toBeVisible();
  const terminal = toolbar.getByRole("button", { name: "Show terminal" });
  await terminal.click();
  await expect(terminal).toHaveAttribute("aria-pressed", "true");
});

test("prompt suggests files after @ and sends on Enter", async ({ page }) => {
  await page.goto("/prompt");
  const field = page.getByRole("textbox", { name: "Message to the agent" });
  await field.click();
  await page.keyboard.type("Fix rounding in @Disc");
  await expect(page.getByRole("option", { name: /Discount\.kt/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue(/@Discount\.kt/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("list", { name: "Sent messages" })).toContainText(
    "Fix rounding in @Discount.kt",
  );
  await expect(field).toHaveValue("");
});

test("command palette opens with the shortcut and runs a search result", async ({ page }) => {
  await page.goto("/command");
  await expect(page.getByRole("button", { name: "Search Everywhere" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Search Everywhere" });
  await expect(dialog).toBeVisible();
  await page.keyboard.type("rt");
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Ran run-tests")).toBeVisible();
});

test("dialog submits its form and Escape cancels", async ({ page }) => {
  await page.goto("/dialog");
  await page.getByRole("button", { name: "New Session…" }).click();
  const dialog = page.getByRole("dialog", { name: "New Agent Session" });
  await dialog.getByRole("button", { name: "Start" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Started: Fix discount rounding")).toBeVisible();
  await page.getByRole("button", { name: "New Session…" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Cancelled")).toBeVisible();
});

test("timeline marks the running step", async ({ page }) => {
  await page.goto("/timeline");
  const steps = page.getByRole("list", { name: "Session steps" });
  await expect(steps.locator('[aria-current="step"]')).toContainText("Running CartControllerTest");
});

test("density switch makes controls roomier and survives a reload", async ({ page }) => {
  await page.goto("/button");
  const run = page.getByRole("button", { name: "Run" });
  await expect(run).toHaveCSS("height", "28px");
  await page
    .getByRole("group", { name: "Density" })
    .getByRole("button", { name: "Comfortable" })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-density", "comfortable");
  await expect(run).toHaveCSS("height", "32px");
  await page.reload();
  await expect(run).toHaveCSS("height", "32px");
});

test('a density saved as the old "default" opens as Compact', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "air-ui-theme",
      JSON.stringify({ state: { theme: "dark", density: "default" }, version: 0 }),
    ),
  );
  await page.goto("/button");
  await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
  await expect(
    page.getByRole("group", { name: "Density" }).getByRole("button", { name: "Compact" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("prompt send is off while empty and turns into Stop while the agent runs", async ({
  page,
}) => {
  await page.goto("/prompt");
  const send = page.getByRole("button", { name: "Send" });
  await expect(send).toBeDisabled();
  const field = page.getByRole("textbox", { name: "Message to the agent" });
  await field.fill("Explain the cart flow");
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByRole("list", { name: "Sent messages" })).toContainText(
    "Explain the cart flow",
  );
  await expect(page.getByRole("status")).toContainText("Claude Agent is working");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await expect(page.getByText("Claude Agent is working")).toBeHidden();
});

test("prompt shows picked files as chips and in the sent message", async ({ page }) => {
  await page.goto("/prompt");
  await page.getByRole("button", { name: "Add file" }).click();
  const field = page.getByRole("textbox", { name: "Message to the agent" });
  await expect(field).toBeFocused();
  await expect(page.getByRole("option", { name: /CartService\.kt/ })).toBeVisible();
  await page.keyboard.type("Disc");
  await page.keyboard.press("Enter");
  const context = page.getByRole("list", { name: "Files in context" });
  await expect(context).toContainText("Discount.kt");
  await page.getByRole("button", { name: "Remove Discount.kt" }).click();
  await expect(context).toBeHidden();
  await expect(field).not.toHaveValue(/Discount/);
  await page.keyboard.type("Check @Order");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const sent = page.getByRole("list", { name: "Sent messages" });
  await expect(sent.locator('[title="src/orders/Order.kt"]')).toHaveText("@Order.kt");
});

test("prompt agent picker switches the agent", async ({ page }) => {
  await page.goto("/prompt");
  await page.getByRole("button", { name: "Agent: Claude Agent" }).click();
  await page.getByRole("menuitem", { name: "Codex" }).click();
  await expect(page.getByRole("button", { name: "Agent: Codex" })).toBeVisible();
});

test("timeline shows a failed step and opens its output", async ({ page }) => {
  await page.goto("/timeline");
  const steps = page.getByRole("list", { name: "Session steps" });
  const failed = steps.getByRole("listitem").filter({ hasText: "CartControllerTest failed" });
  await expect(failed).toHaveAttribute("data-failed", "");
  await expect(failed.getByText("14 tests completed, 2 failed")).toBeHidden();
  await failed.getByRole("button", { name: "Show output" }).click();
  await expect(failed.getByText("14 tests completed, 2 failed")).toBeVisible();
});

test("avatar group lists everyone and counts the rest", async ({ page }) => {
  await page.goto("/avatar");
  const group = page.getByRole("list", { name: /Sam Reed$/ });
  await expect(group).toContainText("+2");
  await expect(group.getByText("MH")).toBeVisible();
});

test("people picker adds by email and Backspace removes the last chip", async ({ page }) => {
  await page.goto("/invite");
  const input = page.getByRole("combobox", { name: "People", exact: true });
  await input.click();
  await input.fill("lena@");
  await page.getByRole("option", { name: /Lena Vogt/ }).click();
  await expect(page.getByRole("button", { name: "Remove Lena Vogt" })).toBeVisible();
  await page.keyboard.press("Escape");
  await input.press("Backspace");
  await expect(page.getByRole("button", { name: "Remove Lena Vogt" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remove Tomás Rey" })).toBeVisible();
});

test("invite dialog enables Invite once someone is picked", async ({ page }) => {
  await page.goto("/invite");
  await page.getByRole("button", { name: "Invite Members…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Invite", exact: true })).toBeDisabled();
  await dialog.getByRole("combobox", { name: "People", exact: true }).fill("Aiko");
  await page.getByRole("option", { name: /Aiko Sato/ }).click();
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText("Invited 1")).toBeVisible();
});

test("toast shows a notification that can be dismissed", async ({ page }) => {
  await page.goto("/toast");
  await page.getByRole("button", { name: "Task finished" }).click();
  const toast = page.locator('[data-slot="toast"]');
  await expect(toast).toContainText("Fix discount rounding is ready for review.");
  await toast.getByRole("button", { name: "Dismiss" }).click();
  await expect(toast).toHaveCount(0);
});

test("switch toggles and a disabled one stays put", async ({ page }) => {
  await page.goto("/switch");
  const emails = page.getByRole("switch", { name: /Failure emails/ });
  await expect(emails).not.toBeChecked();
  await emails.click();
  await expect(emails).toBeChecked();
  await expect(page.getByRole("switch", { name: /Audit log/ })).toBeDisabled();
});

test("meter reports its value", async ({ page }) => {
  await page.goto("/meter");
  const meter = page.getByRole("meter", { name: "Project credits" });
  await expect(meter).toHaveAttribute("aria-valuenow", "4200");
});

test("accordion opens several sections and skips a disabled one", async ({ page }) => {
  await page.goto("/accordion");
  await expect(page.getByRole("textbox", { name: "Instructions" })).toBeVisible();
  await page.getByRole("button", { name: /Triggers/ }).click();
  await expect(page.getByRole("textbox", { name: "Branch filter" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Instructions" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Notifications/ })).toBeDisabled();
});

test("alert dialog confirms and Escape keeps the member", async ({ page }) => {
  await page.goto("/alert-dialog");
  const trigger = page.getByRole("button", { name: "Remove Tomás Rey…" });
  await trigger.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Kept Tomás Rey")).toBeVisible();
  await trigger.click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText("Removed Tomás Rey")).toBeVisible();
});

test("segmented control moves with the arrow keys", async ({ page }) => {
  await page.goto("/segmented");
  const scope = page.getByRole("radiogroup", { name: "Scope" });
  await scope.getByRole("radio", { name: "Project" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(scope.getByRole("radio", { name: "Personal" })).toBeChecked();
  await expect(page.getByText("Only you can use it")).toBeVisible();
});
