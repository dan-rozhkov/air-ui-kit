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
    "Diff",
    "Table",
    "Task list",
    "Terminal",
    "Permission request",
    "Banner",
    "Code block",
    "Radio group",
    "Variables editor",
    "Progress",
    "Chart",
    "Status icon",
    "Gantt",
    "Review card",
    "Chip",
    "Chip picker",
    "Step flow",
    "New task screen",
    "Inbox screen",
    "Agent chat screen",
    "Task timeline screen",
    "Review screen",
    "Code review screen",
    "Pull request screen",
    "App map screen",
    "Project overview screen",
    "Routine screen",
    "Routine draft screen",
    "Usage screen",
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
  await expect(page.getByRole("tabpanel", { name: "Context" })).toContainText("6 files read");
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
  await expect(page.getByRole("menuitem", { name: /Rename Session/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /Move Session to Cloud/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await page.getByRole("button", { name: "Session actions" }).click();
  await page.getByRole("menuitem", { name: /Open in Terminal/ }).click();
  await expect(page.getByText("Chose Open in Terminal")).toBeVisible();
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
  // The first example; the pinned-context example below has its own Send.
  const send = page.getByRole("button", { name: "Send" }).first();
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
  await expect(send).toBeDisabled();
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

test("prompt agent picker switches the agent and its models", async ({ page }) => {
  await page.goto("/prompt");
  await page.getByRole("button", { name: "Model: Opus 5.5" }).click();
  await page.getByRole("menuitem", { name: "Sonnet 5.5" }).click();
  await expect(page.getByRole("button", { name: "Model: Sonnet 5.5" })).toBeVisible();
  await page.getByRole("button", { name: "Agent: Claude Agent" }).click();
  await page.getByRole("menuitem", { name: "Codex" }).click();
  await expect(page.getByRole("button", { name: "Agent: Codex" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Model: GPT/ })).toBeVisible();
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
  await dialog.getByRole("combobox", { name: "People to invite" }).fill("Aiko");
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

test("diff switches views, folds, steps through changes, and takes a line note", async ({
  page,
}) => {
  await page.goto("/diff");
  const view = page.getByRole("region", { name: /Changes in .*Discount\.kt$/ });
  await expect(view.getByRole("table", { name: /^After: .*Discount\.kt$/ })).toContainText(
    "Added: import java.math.RoundingMode",
  );
  await expect(view).toContainText("Why not keep NONE");
  await page.getByRole("radio", { name: "Unified viewer" }).click();
  const table = page.getByRole("table", { name: /^Changes in .*Discount\.kt$/ });
  await expect(table).not.toContainText("require(percent in 0..100)");
  await table.getByRole("button", { name: "6 unchanged lines" }).click();
  await expect(table).toContainText("require(percent in 0..100)");
  await table.getByRole("button", { name: "Add note on line 4", exact: true }).click();
  await page.getByRole("textbox", { name: "Note" }).fill("Keep imports sorted");
  await page.keyboard.press("Enter");
  const note = table.getByRole("article").filter({ hasText: "Keep imports sorted" });
  await expect(note).toBeVisible();
  await note.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(note).toHaveCount(0);
  // Focus is back on line 4, in the first change: F7 steps to the second.
  await page.keyboard.press("F7");
  await expect(table.getByRole("rowgroup", { name: "Change 2" })).toBeFocused();
  await page.getByRole("button", { name: "Compare Next File" }).click();
  await expect(page.getByRole("table", { name: /^Changes in .*CartTotals\.kt$/ })).toBeVisible();
});

test("table sorts, selects and pages", async ({ page }) => {
  await page.goto("/table");
  const table = page.getByRole("table", { name: "Automation runs" });
  await expect(table.getByRole("row").nth(1)).toContainText("#230");
  await page.getByRole("button", { name: "Credits" }).click();
  await expect(page.getByRole("columnheader", { name: "Credits" })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
  await page.getByRole("checkbox", { name: "Select all rows" }).click();
  await expect(page.getByText("8 selected")).toBeVisible();
  await page.getByRole("navigation", { name: "Pages" }).getByText("2", { exact: true }).click();
  await expect(page.getByText("9–16 of 23")).toBeVisible();
});

test("task list moves the selection with the arrow keys", async ({ page }) => {
  await page.goto("/tasks");
  await page.getByRole("option", { name: /Fix discount rounding/ }).click();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText("Open: Upgrade Ktor to 3.2")).toBeVisible();
  await expect(page.getByRole("option", { name: /Upgrade Ktor/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("terminal renders ANSI colours without escape codes", async ({ page }) => {
  await page.goto("/terminal");
  const log = page.getByRole("log", { name: "Terminal output" });
  await expect(log).toContainText("BUILD FAILED");
  await expect(log).not.toContainText("[0m");
  await expect(log.getByText("FAILED", { exact: true }).first()).toHaveClass(/text-ansi-red/);
});

test("chart axis labels take the muted text colour", async ({ page }) => {
  await page.goto("/overview?frame=1");
  const label = page.locator(".recharts-cartesian-axis-tick-value").first();
  await expect(label).toBeVisible();
  const [fill, muted] = await label.evaluate((el) => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = "var(--text-muted)";
    const colors = [getComputedStyle(el).fill, getComputedStyle(probe).color];
    probe.remove();
    return colors;
  });
  expect(fill).toBe(muted);
});

test("placeholders use their own colour, not the disabled one", async ({ page }) => {
  await page.goto("/new-task?frame=1");
  const box = page.getByPlaceholder(/Describe the task/);
  const [placeholder, token] = await box.evaluate((el) => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = "var(--text-placeholder, red)";
    const colors = [getComputedStyle(el, "::placeholder").color, getComputedStyle(probe).color];
    probe.remove();
    return colors;
  });
  expect(placeholder).toBe(token);
});

test("a waiting permission request says it needs approval", async ({ page }) => {
  await page.goto("/permission");
  const card = page.getByRole("region", { name: "Claude Agent asks for permission" });
  await expect(card.getByText("Needs approval")).toBeVisible();
  await card.getByRole("button", { name: "Deny" }).click();
  await expect(card).toBeHidden();
  await expect(page.getByText("Denied:")).toBeVisible();
});

test("permission request records the answer", async ({ page }) => {
  await page.goto("/permission");
  await page
    .getByRole("region", { name: "Claude Agent asks for permission" })
    .getByRole("button", { name: "Allow once" })
    .click();
  await expect(page.getByText("Allowed once:")).toBeVisible();
  await expect(page.getByText("Claude Agent: once")).toBeVisible();
});

test("banner action resumes and the error banner is an alert", async ({ page }) => {
  await page.goto("/banner");
  await expect(page.getByRole("alert")).toContainText("startup script exited with code 1");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByText("Environment resumed.")).toBeVisible();
});

test("code block copies its code", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/code");
  await page.getByRole("button", { name: "Copy startup.sh" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("npm ci --no-audit");
});

test("radio group skips disabled options", async ({ page }) => {
  await page.goto("/radio");
  const group = page.getByRole("radiogroup", { name: "What to do with the changes" });
  await expect(group.getByRole("radio", { name: /Create a PR/ })).toBeDisabled();
  await group.getByRole("radio", { name: "Push to the source branch" }).click();
  await expect(group.getByRole("radio", { name: "Push to the source branch" })).toBeChecked();
});

test("variables editor flags a repeated name and hides secrets", async ({ page }) => {
  await page.goto("/env");
  await expect(page.getByText("Duplicate name: NODE_ENV")).toBeVisible();
  await page.getByRole("button", { name: "Remove row 4" }).click();
  await expect(page.getByText(/Duplicate name/)).toHaveCount(0);
  await expect(page.getByLabel("Value, row 2", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
  await page.getByRole("button", { name: "Secret, row 1" }).click();
  await expect(page.getByLabel("Value, row 1", { exact: true })).toHaveAttribute(
    "type",
    "password",
  );
  await page.getByRole("button", { name: "Add variable" }).click();
  await expect(page.getByLabel("Name, row 4")).toBeVisible();
});

test("progress runs from unknown to done", async ({ page }) => {
  await page.goto("/progress");
  await page.getByRole("button", { name: "Create environment" }).click();
  const bar = page.getByRole("progressbar").first();
  await expect(bar).not.toHaveAttribute("aria-valuenow");
  await expect(bar).toHaveAttribute("aria-valuenow", "5", { timeout: 8000 });
});

test("charts render, filter by range and show a tooltip", async ({ page }) => {
  await page.goto("/chart");
  const credits = page.getByRole("figure", { name: "AI credits by agent per day" });
  await expect(credits.locator(".recharts-bar-rectangle").first()).toBeVisible();
  await expect(page.getByRole("figure", { name: "AI credits by model" })).toBeVisible();
  await expect(page.getByRole("region", { name: "AI contribution rate" })).toContainText("38.4%");
  await expect(page.getByRole("link", { name: "Open AI contribution rate" })).toBeVisible();

  const bars = credits.locator(".recharts-bar-rectangle");
  const fourteen = await bars.count();
  await page.getByRole("radio", { name: "7 days" }).click();
  await expect(bars).not.toHaveCount(fourteen);

  await credits.locator(".recharts-bar-rectangle").first().hover();
  const tooltip = credits.locator("[data-slot=chart-tooltip]");
  await expect(tooltip).toContainText("Junie");
  await expect(tooltip).toContainText("Total");

  await expect(
    page.getByRole("img", { name: /^Mira Holm's AI credits: Junie 1,840 \(52%\)/ }),
  ).toBeVisible();
});

test("inbox screen collapses a group and answers an ask", async ({ page }) => {
  await page.goto("/inbox?frame=1");
  const inbox = page.getByRole("region", { name: "Inbox" });
  const needsYou = inbox.getByRole("button", { name: /Needs you/ });
  await expect(needsYou).toHaveAttribute("aria-expanded", "true");
  await expect(inbox.getByRole("button", { name: /Ship the cart API timeout fix/ })).toBeVisible();
  await needsYou.click();
  await expect(inbox.getByRole("button", { name: /Ship the cart API timeout fix/ })).toBeHidden();

  const details = page.getByRole("region", { name: "Task details" });
  await expect(
    details.getByRole("heading", { name: "Fix discount rounding at checkout" }),
  ).toBeVisible();
  const submit = details.getByRole("button", { name: "Submit" });
  await expect(submit).toBeDisabled();
  await details.getByRole("button", { name: /On each line item/ }).click();
  await expect(submit).toBeEnabled();

  await details.getByRole("button", { name: "Close" }).click();
  await expect(details).toBeHidden();
  await page.getByRole("button", { name: "Task details" }).click();
  await expect(page.getByRole("region", { name: "Task details" })).toBeVisible();
});

for (const screen of [
  { path: "/inbox", main: "Inbox", side: "Task details" },
  { path: "/schedule", main: "Tasks", side: "Step details", open: "Step details" },
  { path: "/chat", main: "Chat", side: "Changes" },
  { path: "/review", main: "Task", side: "Notifications" },
]) {
  test(`${screen.path} widens the side panel to the whole window and back`, async ({ page }) => {
    await page.goto(`${screen.path}?frame=1`);
    if (screen.open) await page.getByRole("button", { name: screen.open }).click();
    const main = page.getByRole("region", { name: screen.main, exact: true });
    const side = page.getByRole("region", { name: screen.side, exact: true });
    await expect(main).toBeVisible();
    const narrow = (await side.boundingBox())?.width ?? 0;

    await side.getByRole("button", { name: "Expand panel" }).click();
    await expect(main).toBeHidden();
    expect((await side.boundingBox())?.width ?? 0).toBeGreaterThan(narrow + 300);

    await side.getByRole("button", { name: "Collapse panel" }).click();
    await expect(main).toBeVisible();
    await expect(side.getByRole("button", { name: "Expand panel" })).toBeVisible();
  });
}

test("agent chat screen expands a tool call, allows a command and sends a follow-up", async ({
  page,
}) => {
  await page.goto("/chat?frame=1");
  const chat = page.getByRole("region", { name: "Chat" });

  const processed = chat.getByRole("button", { name: "Processed" }).first();
  await expect(processed).toHaveAttribute("aria-expanded", "false");
  await processed.click();
  await expect(chat.getByRole("list", { name: "Steps", exact: true }).first()).toBeVisible();

  const edit = chat.getByRole("button", { name: /^Discount\.kt/ });
  await edit.click();
  await expect(edit).toHaveAttribute("aria-expanded", "true");

  await expect(chat.getByRole("status", { name: "Agent status" })).toHaveText(
    "Waiting for your answer",
  );
  await chat.getByRole("button", { name: "Allow once" }).click();
  await expect(chat.getByRole("button", { name: /Ran \.\/gradlew detekt/ })).toBeVisible();
  await expect(chat.getByRole("region", { name: "Changed since last turn" })).toBeVisible();

  await chat.getByRole("textbox", { name: "Follow-up" }).fill("Open a PR with these changes");
  await chat.getByRole("button", { name: "Send" }).click();
  await expect(chat.getByRole("list", { name: "Messages" })).toContainText(
    "Open a PR with these changes",
  );
  await expect(chat.getByRole("status", { name: "Agent status" })).toHaveText("Baking");
  await chat.getByRole("button", { name: "Stop" }).click();
  await expect(chat.getByRole("status", { name: "Agent status" })).toHaveText("Stopped by you");
});

test("a screen sits in an iframe and opens alone", async ({ page }) => {
  await page.goto("/inbox");
  const open = page.getByRole("link", { name: "Open in new tab" });
  await expect(open).toHaveAttribute("href", "/inbox?frame=1");
  const screen = page.frameLocator('iframe[title="Inbox screen"]');
  await expect(screen.getByRole("region", { name: "Inbox" })).toBeVisible();
  await expect(screen.getByRole("navigation", { name: "Components" })).toHaveCount(0);

  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(screen.locator("html")).toHaveAttribute("data-theme", "light");
});

test("screens link to each other, alone and inside the catalog", async ({ page }) => {
  await page.goto("/chat?frame=1");
  await page
    .getByRole("navigation", { name: "Air" })
    .getByRole("link", { name: "Projects" })
    .click();
  await expect(page).toHaveURL(/\/overview\?frame=1$/);
  await page
    .getByRole("list", { name: "Needs you" })
    .getByRole("link", { name: /delay email/ })
    .click();
  await expect(page).toHaveURL(/\/review\?frame=1$/);
  await page.getByRole("link", { name: /Pick where to round the discount/ }).click();
  await expect(page).toHaveURL(/\/schedule\?frame=1$/);
  await page.getByRole("link", { name: "Inbox" }).click();
  await page.getByRole("link", { name: "Open task" }).click();
  await expect(page).toHaveURL(/\/chat\?frame=1$/);

  await page.goto("/routines");
  const screen = page.frameLocator('iframe[title="Routine screen"]');
  await screen.getByRole("link", { name: "New routine" }).click();
  await expect(page).toHaveURL(/\/routine-draft$/);
  await expect(page.getByRole("heading", { level: 1, name: "Routine draft screen" })).toBeVisible();
});

test("sidebar hides for a whole-screen view and stays hidden after a reload", async ({ page }) => {
  await page.goto("/inbox");
  const toggle = page.getByRole("button", { name: "Components sidebar" });
  const nav = page.getByRole("navigation", { name: "Components" });
  await expect(nav.getByRole("heading", { name: "Screens" })).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await page.reload();
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(nav.getByRole("link", { name: "Agent chat screen" })).toBeVisible();
});

test("the app mark opens the new task screen, and a sent task opens its chat", async ({ page }) => {
  await page.goto("/chat?frame=1");
  await page
    .getByRole("navigation", { name: "Air" })
    .getByRole("link", { name: "New task" })
    .click();
  await expect(page).toHaveURL(/\/new-task\?frame=1$/);

  const form = page.getByRole("main", { name: "New task" });
  await form.getByRole("button", { name: "Repository: shop-api" }).click();
  await page.getByRole("menuitem", { name: "storefront" }).click();
  await expect(form.getByRole("button", { name: "Repository: storefront" })).toBeVisible();
  await form.getByRole("button", { name: "Permission mode: Plan" }).click();
  await page.getByRole("menuitem", { name: "Auto-Edit" }).click();
  await expect(form.getByRole("button", { name: "Permission mode: Auto-Edit" })).toBeVisible();

  const send = form.getByRole("button", { name: "Send" });
  await expect(send).toBeDisabled();
  await form.getByRole("textbox", { name: "Task" }).fill("Add a dark theme to checkout");
  await send.click();
  await expect(page).toHaveURL(/\/chat\?frame=1$/);

  for (const from of ["/inbox", "/schedule", "/overview"]) {
    await page.goto(`${from}?frame=1`);
    await page.getByRole("link", { name: "New task", exact: true }).last().click();
    await expect(page).toHaveURL(/\/new-task\?frame=1$/);
  }

  await page.getByRole("option", { name: "Upgrade Ktor to 3.2" }).click();
  await expect(page).toHaveURL(/\/chat\?frame=1$/);
});

test("pill tabs follow the arrow keys", async ({ page }) => {
  await page.goto("/tabs");
  const sections = page.getByRole("tablist", { name: "Task sections" });
  await sections.getByRole("tab", { name: /Asks/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(sections.getByRole("tab", { name: "Activity" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("status icons are named", async ({ page }) => {
  await page.goto("/status");
  await expect(page.getByRole("img", { name: "Needs you" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Done" })).toBeVisible();
});

test("gantt selects a step and reads its status and start", async ({ page }) => {
  await page.goto("/gantt");
  const steps = page.getByRole("region", { name: "Steps today" });
  const row = steps.getByRole("button", {
    name: /Run the checkout test suite, In progress, 3:05 PM to 4:30 PM/,
  });
  await row.click();
  await expect(row).toHaveAttribute("aria-current", "true");
});

test("gantt draws dependencies and moves a step by keys and by drag", async ({ page }) => {
  await page.goto("/gantt");
  const plan = page.getByRole("region", { name: "Rounding fix plan" });
  await expect(plan.locator('[data-slot="gantt-link"]')).toHaveCount(0);
  await page.getByRole("switch", { name: "Show dependencies" }).click();
  await expect(plan.locator('[data-slot="gantt-link"]')).toHaveCount(6);

  const suite = plan.getByRole("button", { name: /^Run tests, Queued, 4:20 PM to 5:30 PM/ });
  await suite.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    plan.getByRole("button", { name: /^Run tests, Queued, 4:30 PM to 5:40 PM, after Refund rule/ }),
  ).toBeFocused();

  const bar = plan.locator('[data-slot="gantt-bar"]').nth(4);
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 180, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  const moved = plan.getByRole("button", { name: /^Run tests, Queued/ });
  await expect(moved).toHaveAttribute("aria-current", "true");
  await expect(moved).not.toHaveAccessibleName(/4:30 PM to 5:40 PM/);
  // It now starts before the steps it waits for end: those arrows are marked late.
  await expect(plan.locator('[data-slot="gantt-link"] path[stroke-dasharray]')).not.toHaveCount(0);
});

test("review card offers approve and request changes", async ({ page }) => {
  await page.goto("/review-card");
  const card = page.getByRole("article", { name: "Merge shop-api #312 into main" });
  await expect(card.getByRole("button", { name: "Approve" })).toBeVisible();
  await expect(card.getByRole("button", { name: "Request changes" })).toBeVisible();
});

test("week columns read out each day", async ({ page }) => {
  await page.goto("/chart");
  await expect(
    page.getByRole("img", { name: /Completed tasks per day: Fri 2, Sat 0/ }),
  ).toBeVisible();
  await expect(page.getByRole("table", { name: "Open tasks by status" })).toContainText(
    "Needs you",
  );
});

test("timeline screen opens the step you click", async ({ page }) => {
  await page.goto("/schedule?frame=1");
  await page.getByRole("button", { name: /Update the Ktor client to 3.2/ }).click();
  await expect(
    page.getByRole("region", { name: "Step details" }).getByRole("heading", { level: 2 }),
  ).toHaveText("Update the Ktor client to 3.2");
});

test("timeline screen shows dependencies from the display options", async ({ page }) => {
  await page.goto("/schedule?frame=1");
  const steps = page.getByRole("region", { name: "Steps today" });
  await expect(steps.locator('[data-slot="gantt-link"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Display options" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Show dependencies" }).click();
  await expect(steps.locator('[data-slot="gantt-link"]')).toHaveCount(7);
  await expect(page.getByRole("menuitemcheckbox", { name: "Show dependencies" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("timeline screen scrolls the gantt sideways and keeps the step list in place", async ({
  page,
}) => {
  await page.goto("/schedule?frame=1");
  const steps = page.getByRole("region", { name: "Steps today" });
  const scroller = steps.locator("xpath=..");
  const title = steps.getByText("Step", { exact: true });
  const before = await title.boundingBox();
  const { scrolled } = await scroller.evaluate((node) => {
    node.scrollLeft = 400;
    return { scrolled: node.scrollLeft };
  });
  expect(scrolled).toBeGreaterThan(0);
  expect((await title.boundingBox())?.x).toBe(before?.x);
});

test("review screen lists notifications in the right sidebar", async ({ page }) => {
  await page.goto("/review?frame=1");
  const notices = page.getByRole("region", { name: "Notifications" });
  await expect(notices.getByRole("region", { name: /Needs action/ })).toContainText(
    "Pick where to round the discount",
  );
  await page.getByRole("button", { name: "Notifications", pressed: true }).click();
  await expect(notices).toBeHidden();
  await expect(
    page.getByRole("article", { name: "Review: Order delay emails, 3-email sequence" }),
  ).toBeVisible();
  await expect(page.getByRole("table", { name: "Emails" })).toContainText(
    "Sorry for the wait. Want a refund?",
  );
});

test("overview screen sums up the week and lists what needs you", async ({ page }) => {
  await page.goto("/overview?frame=1");
  await expect(page.getByRole("list", { name: "Needs you" }).getByRole("listitem")).toHaveCount(5);
  await expect(page.getByRole("list", { name: "Checks" })).toContainText("Unit tests");
  await expect(page.getByRole("region", { name: "Steps today" })).toBeVisible();
});

test("overview screen hides a widget and shows it again", async ({ page }) => {
  await page.goto("/overview?frame=1");
  const chart = page.getByRole("heading", { name: "Agent hours per day" });
  await page.getByRole("button", { name: "Agent hours per day widget options" }).click();
  await page.getByRole("menuitem", { name: "Hide widget" }).click();
  await expect(chart).toHaveCount(0);
  const widgets = page.getByRole("button", { name: "Widgets 1 hidden" });
  await expect(widgets).toBeFocused();
  await widgets.click();
  const item = page.getByRole("menuitemcheckbox", { name: "Agent hours per day" });
  await expect(item).not.toBeChecked();
  await item.click();
  await expect(item).toBeChecked();
  await expect(chart).toBeVisible();
});

test("overview screen moves widgets from their menu and by dragging", async ({ page }) => {
  await page.goto("/overview?frame=1");
  const titles = page.getByRole("region", { name: "Project" }).getByRole("heading", { level: 2 });
  await expect(titles.first()).toHaveText("Tasks");
  await page.getByRole("button", { name: "Tasks widget options" }).click();
  await page.getByRole("menuitem", { name: "Move later" }).click();
  await expect(titles.nth(0)).toHaveText("Needs you");
  await expect(titles.nth(1)).toHaveText("Tasks");

  // A widget dragged by its top line takes the place of the one it is dropped on.
  const from = await page.getByRole("heading", { name: "Agent time" }).boundingBox();
  const to = await titles.first().boundingBox();
  if (!from || !to) throw new Error("The widget titles are not on screen");
  await page.mouse.move(from.x + 10, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 10, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(titles.first()).toHaveText("Agent time");
  await page.getByRole("button", { name: /^Widgets/ }).click();
  await page.getByRole("menuitem", { name: "Reset layout" }).click();
  await expect(titles.first()).toHaveText("Tasks");
});

test("chips name what a step uses", async ({ page }) => {
  await page.goto("/chip");
  await expect(page.getByText("shop-api-bugs")).toBeVisible();
  await expect(page.getByRole("button", { name: "Triage runbook" })).toBeVisible();
});

test("chip picker searches and picks who runs a step", async ({ page }) => {
  await page.goto("/chip-picker");
  await page.getByRole("button", { name: "Who reproduces the issue" }).click();
  await page.getByRole("combobox", { name: "Search members" }).fill("jun");
  await page.getByRole("option", { name: "Junie" }).click();
  await expect(page.getByText("Runs as Junie")).toBeVisible();
});

test("step flow selects a step and lists outcomes", async ({ page }) => {
  await page.goto("/step-flow");
  const flow = page.getByRole("list", { name: "Actions" });
  const notify = flow.getByRole("button", { name: "Notify a person" });
  await notify.click();
  await expect(notify).toHaveAttribute("aria-pressed", "true");
  await expect(flow.getByRole("list", { name: "Outcomes" }).getByRole("listitem")).toHaveCount(2);
});

test("routine screen changes a step's agent and filters runs", async ({ page }) => {
  await page.goto("/routines?frame=1");
  await page.getByRole("button", { name: "Who does Draft a PR after Clear fix" }).click();
  await page.getByRole("option", { name: "Gemini" }).click();
  await expect(
    page.getByRole("button", { name: "Who does Draft a PR after Clear fix" }),
  ).toContainText("Gemini");
  const runs = page.getByRole("table", { name: "Latest runs" });
  await expect(runs.getByRole("row")).toHaveCount(15);
  await page.getByRole("tab", { name: /Needs attention/ }).click();
  await expect(runs.getByRole("row")).toHaveCount(2);
  await expect(runs).toContainText("Refund rounding question");
});

test("routine draft screen saves the sketched routine", async ({ page }) => {
  await page.goto("/routine-draft?frame=1");
  const draft = page.getByRole("article", { name: "Daily bug sweep" });
  await expect(
    draft.getByRole("list", { name: "Routine steps" }).getByRole("listitem"),
  ).toHaveCount(4);
  await draft.getByRole("button", { name: "Save routine" }).click();
  await expect(draft).toContainText("Saved as a draft");
});

test("code review screen opens a file, takes a note and discards the review", async ({ page }) => {
  await page.goto("/code-review?frame=1");
  const review = page.getByRole("region", { name: "Code review" });
  const editor = page.getByRole("region", { name: "Editor" });
  const files = review.getByRole("tree", { name: "Files to review" });
  await expect(review).toContainText("5 files · 2 viewed");

  const totals = files.getByRole("treeitem", { name: /CartTotals\.kt/ });
  await expect(totals).toContainText("not viewed");
  await totals.getByText("CartTotals.kt").click();
  await expect(totals).toHaveAttribute("aria-selected", "true");
  await expect(totals).not.toContainText("not viewed");
  await expect(review).toContainText("5 files · 3 viewed");
  await expect(editor).toContainText("Code Review: CartTotals.kt");

  // With notes, Finish is a link to the session; with none, a disabled button.
  const finish = review.getByRole("link", { name: "Finish & Attach Comments" });
  const finishOff = review.getByRole("button", { name: "Finish & Attach Comments" });
  await expect(finish).toHaveAttribute("href", "/chat?frame=1");
  await review.getByRole("button", { name: "Cancel" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Discard the Code Review?" });
  await expect(dialog).toContainText("Delete the note of this review");
  await dialog.getByRole("button", { name: "Discard" }).click();
  await expect(dialog).toBeHidden();
  await expect(finishOff).toBeDisabled();
  await expect(review).toContainText("5 files · 0 viewed");

  await editor
    .getByRole("button", { name: /^Add note on line/ })
    .first()
    .click();
  await editor.getByRole("textbox", { name: "Note" }).fill("Cover a cart with no lines.");
  await editor.getByRole("button", { name: "Add Note", exact: true }).click();
  await expect(editor.getByRole("article", { name: "Note" })).toContainText(
    "Cover a cart with no lines.",
  );
  await expect(finish).toBeVisible();

  await editor.getByRole("radio", { name: "Unified viewer" }).click();
  await expect(editor).toContainText("Current");

  await review.getByRole("button", { name: /Review scope/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Local changes" }).click();
  await page.keyboard.press("Escape");
  await expect(review.getByRole("button", { name: /Review scope/ })).toHaveText(/2 commits/);
  await expect(files.getByRole("treeitem", { name: /DiscountTest\.kt/ })).toBeVisible();
});

test("usage screen charts adoption and filters by agent", async ({ page }) => {
  await page.goto("/usage?frame=1");
  await expect(
    page.getByRole("navigation", { name: "Air" }).getByRole("link", { name: "Usage" }),
  ).toHaveAttribute("aria-current", "page");
  const credits = page.getByRole("region", { name: "AI credit consumption" });
  await expect(
    page.getByRole("figure", { name: "Principals with AI access and active AI consumers" }),
  ).toBeVisible();
  await credits.getByRole("combobox", { name: "Agent" }).click();
  await page.getByRole("option", { name: "Codex" }).click();
  await expect(credits.locator('[data-slot="chart-legend"] li')).toHaveCount(1);
  await expect(
    page.getByRole("table", { name: "AI credit limit hits" }).getByRole("row"),
  ).toHaveCount(9);
  await page.getByRole("combobox", { name: "Time range" }).click();
  await page.getByRole("option", { name: "Last 7 days" }).click();
  await expect(
    page.getByRole("table", { name: "AI credit limit hits" }).getByRole("row"),
  ).toHaveCount(8);
});

test("usage screen opens a principal's and a group's consumption details", async ({ page }) => {
  await page.goto("/usage?frame=1");
  await page.getByRole("tab", { name: "Credit consumption" }).click();
  await page.getByRole("button", { name: /Mira Holm/ }).click();
  const details = page.getByRole("region", { name: "Consumption details" });
  await expect(details.getByRole("heading", { name: "Mira Holm" })).toBeVisible();
  await expect(details.getByRole("link", { name: "Contact" })).toHaveAttribute(
    "href",
    "mailto:mira@shop.dev",
  );
  await expect(
    details.getByRole("list", { name: "Sessions with most AI credits used" }).getByRole("listitem"),
  ).toHaveCount(4);

  await page.getByRole("tab", { name: "Groups" }).click();
  await page.getByRole("button", { name: "Collapse Backend" }).click();
  await expect(page.getByRole("button", { name: /^Payments/ })).toBeHidden();
  await page.getByRole("button", { name: /^Web/ }).click();
  await expect(details.getByRole("heading", { name: "Web" })).toBeVisible();
  await details.getByRole("textbox", { name: "Search users" }).fill("jonas");
  await expect(details.getByRole("list", { name: "Users" }).getByRole("listitem")).toHaveCount(1);
  await details.getByRole("button", { name: "Close details" }).click();
  await expect(details).toBeHidden();
});

test("workflow canvas selects a step and turns the flow", async ({ page }) => {
  await page.goto("/workflow-canvas");
  const canvas = page.getByRole("region", { name: "Failing test steps" });
  await expect(canvas.locator("[data-slot=workflow-node]")).toHaveCount(5);
  await expect(canvas.getByRole("list", { name: "Outcomes" })).toContainText("Otherwise");
  await expect(canvas.locator("[data-slot=workflow-edge][data-kind=return]")).toHaveCount(1);
  await canvas.getByRole("button", { name: "Fix the code" }).click();
  await expect(canvas.getByRole("button", { name: "Fix the code" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("radio", { name: "Detailed" }).click();
  await expect(canvas).toContainText("Run the test fifty times");
  await page.getByRole("radio", { name: "Left to right" }).click();
  await expect(canvas.locator("[data-slot=workflow-edge]")).toHaveCount(5);
});

test("chip, select and prompt take the workflow variants", async ({ page }) => {
  await page.goto("/chip");
  await page.getByRole("button", { name: "Remove autobuild-qa" }).click();
  await expect(page.getByRole("button", { name: "Remove autobuild-qa" })).toHaveCount(0);
  await page.goto("/prompt");
  const context = page.getByRole("region", { name: "Context: Review" });
  await expect(context).toContainText("Review every PR against the approved spec");
  await context.getByRole("button", { name: "Remove Review from the message" }).click();
  await expect(context).toBeHidden();
  await page.goto("/select");
  await page.getByRole("combobox", { name: "Owner" }).click();
  await page.getByRole("option", { name: "Tester" }).click();
  await expect(page.getByRole("combobox", { name: "Owner" })).toHaveText(/Tester/);
});

test("workflow screen edits a step and switches workflows", async ({ page }) => {
  await page.goto("/workflows?frame=1");
  await expect(page.getByRole("link", { name: "Workflows" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const canvas = page.getByRole("region", { name: "Hotfix steps" });
  const settings = page.getByRole("region", { name: "Step settings" });
  const chat = page.getByRole("region", { name: "Workflow chat" });
  await expect(settings.getByRole("heading", { name: "Touches payments?" })).toBeVisible();
  await expect(settings.getByRole("checkbox", { name: "Route by condition" })).toBeChecked();
  await expect(settings.getByRole("combobox", { name: "Decided by" })).toHaveText(/Automatic/);
  await expect(chat.getByRole("region", { name: "Context: Touches payments?" })).toContainText(
    "Check the diff for files under payments/",
  );

  // Selecting another step moves the settings and the chat context with it.
  await canvas.getByRole("button", { name: "Watch the error rate" }).click();
  await expect(settings.getByRole("heading", { name: "Watch the error rate" })).toBeVisible();
  await expect(settings.getByRole("combobox", { name: "On fail, return to" })).toHaveText(/Patch/);
  await expect(chat.getByRole("textbox", { name: "Message" })).toHaveAttribute(
    "placeholder",
    "Ask about or change Watch the error rate…",
  );

  // A gate change redraws the card.
  await settings.getByRole("combobox", { name: "Gate" }).click();
  await page.getByRole("option", { name: "User approval" }).click();
  const watch = canvas
    .locator("[data-slot=workflow-node]")
    .filter({ hasText: "Watch the error rate" });
  await expect(watch).toContainText("User approval");

  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByRole("status", { name: "Zoom level" })).toHaveText("100%");

  await page.getByRole("button", { name: /Workflow: Hotfix/ }).click();
  await page.getByRole("menuitem", { name: "API change" }).click();
  await expect(page.getByRole("region", { name: "API change steps" })).toContainText(
    "Contract tests",
  );
});

test("every screen has the same rail, marks its view and links each view", async ({ page }) => {
  // Each screen and the rail item that shows as current on it.
  const screens: [string, string][] = [
    ["/new-task", "New task"],
    ["/inbox", "Inbox"],
    ["/review", "Inbox"],
    ["/chat", "Tasks"],
    ["/schedule", "Tasks"],
    ["/code-review", "Tasks"],
    ["/pull-request", "Tasks"],
    ["/routine-draft", "Tasks"],
    ["/workflows", "Workflows"],
    ["/overview", "Projects"],
    ["/app-map", "Projects"],
    ["/routines", "Routines"],
    ["/usage", "Usage"],
  ];
  // Each rail link and the screen it opens.
  const links: [string, string][] = [
    ["New task", "/new-task"],
    ["Inbox", "/inbox"],
    ["Tasks", "/schedule"],
    ["Workflows", "/workflows"],
    ["Projects", "/overview"],
    ["Routines", "/routines"],
    ["Usage", "/usage"],
  ];
  for (const [path, current] of screens) {
    await page.goto(`${path}?frame=1`);
    const rail = page.getByRole("navigation", { name: "Air" });
    await expect(rail.getByRole("link")).toHaveCount(links.length);
    await expect(rail.getByRole("link", { name: "Recent" })).toHaveCount(0);
    for (const [name, to] of links) {
      const link = rail.getByRole("link", { name, exact: true });
      await expect(link, `${name} on ${path}`).toHaveAttribute("href", `${to}?frame=1`);
      if (name === current) await expect(link).toHaveAttribute("aria-current", "page");
      else await expect(link).not.toHaveAttribute("aria-current", "page");
    }
  }
  // Every link opens its screen, from the Workflow screen and back.
  for (const [name, to] of links) {
    await page.goto("/workflows?frame=1");
    await page
      .getByRole("navigation", { name: "Air" })
      .getByRole("link", { name, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`${to}\\?frame=1$`));
    await page
      .getByRole("navigation", { name: "Air" })
      .getByRole("link", { name: "Workflows" })
      .click();
    await expect(page).toHaveURL(/\/workflows\?frame=1$/);
    await expect(page.getByTestId("workflow-screen")).toBeVisible();
  }
});

test("journey review screen opens state groups and walks the screens", async ({ page }) => {
  await page.goto("/journey?frame=1");
  const review = page.getByRole("region", { name: "UI journey review" });
  const canvas = review.getByRole("application", { name: /Linear Mobile onboarding journey/ });
  await expect(canvas.getByRole("button", { name: /^Welcome, / })).toBeVisible();

  // A step's chip hides and shows its states.
  const form = canvas.getByRole("region", { name: "Workspace form" });
  await expect(form).toBeVisible();
  const chip = canvas.getByRole("button", { name: "Workspace form, 3 states" });
  await expect(chip).toHaveAttribute("aria-expanded", "true");
  await chip.click();
  await expect(form).toHaveCount(0);
  await expect(canvas.getByRole("button", { name: /^Region menu/ })).toHaveCount(0);
  await chip.click();
  await expect(canvas.getByRole("button", { name: /^Region menu/ })).toBeVisible();

  // Zoom changes the level.
  const zoom = review.getByLabel("Zoom level");
  const before = await zoom.textContent();
  await review.getByRole("button", { name: "Zoom in" }).click();
  await expect(zoom).not.toHaveText(before ?? "");

  // A thumbnail opens the screen near full size, with Prev and Next through every screen.
  await canvas.getByRole("button", { name: /^Region menu/ }).click();
  const detail = page.getByRole("dialog", { name: "Region menu" });
  await expect(detail).toBeVisible();
  const screens = detail.getByRole("tree", { name: "Screens" });
  await expect(screens.getByRole("treeitem", { name: "Region menu" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await detail.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("dialog", { name: "Hosted in the EU" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("dialog", { name: "Region menu" })).toBeVisible();
  // The tree on the left jumps to any screen.
  await page.getByRole("treeitem", { name: "Welcome", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Welcome" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("app map screen lays out both apps and opens a screen's details", async ({ page }) => {
  await page.goto("/app-map?frame=1");
  const map = page.getByRole("region", { name: "App map" });
  const canvas = map.getByRole("application", { name: /Map of Buddy/ });
  // ELK lays the map out after the first render.
  await expect(canvas.getByRole("button", { name: /^Remaining budget/ })).toBeVisible();
  await expect(map).toContainText("15 screens · 10 runs");
  await expect(map.getByRole("list", { name: "Areas" })).toContainText("Budget");

  // The screen with a bug opens first: its bug, transitions and tests.
  const details = page.getByRole("region", { name: "Screen" });
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("Remaining budget");
  await expect(details.getByRole("region", { name: "Bugs" })).toContainText("last month");
  await details.getByRole("radio", { name: /^In/ }).click();
  await details.getByRole("button", { name: /Budget plan/ }).click();
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("Budget plan");

  // A screen on the map opens from the keyboard, even when it is off the visible canvas.
  await canvas.getByRole("button", { name: /^Overview, Overview/ }).focus();
  await page.keyboard.press("Enter");
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("Overview");
  const zoom = canvas.getByLabel("Zoom level");
  const before = await zoom.textContent();
  await canvas.getByRole("button", { name: "Zoom in" }).click();
  await expect(zoom).not.toHaveText(before ?? "");

  // The desktop app: wide captures, its own areas.
  await map.getByRole("button", { name: "App: Buddy" }).click();
  await page.getByRole("menuitem", { name: /Origin/ }).click();
  await expect(map).toContainText("18 screens · 7 runs");
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("Transactions");
  await details.getByRole("button", { name: "Close screen" }).click();
  await expect(details).toHaveCount(0);
});

test("pull request screen shows the merged PR across its tabs", async ({ page }) => {
  await page.goto("/pull-request?frame=1");
  const pr = page.getByRole("region", { name: "Pull request" });
  await expect(pr.getByRole("heading", { level: 2 })).toHaveText(/PR #496/);

  // The checks are one line; the list opens on demand.
  const checks = pr.getByRole("region", { name: "Checks" });
  await expect(checks).toContainText("All 9 checks passed");
  await checks.getByRole("button", { name: "Show checks" }).click();
  await expect(checks.locator("[data-state=passed]")).toHaveCount(9);
  await expect(pr.getByRole("region", { name: "Reading guide" })).toContainText(
    "packages/auth/webauthn.ts",
  );

  await pr.getByRole("tab", { name: /Evidence/ }).click();
  await expect(pr.getByRole("list", { name: "Captures" }).getByRole("listitem")).toHaveCount(6);

  // Changes is the Tasks changes panel with the files as a tree.
  await pr.getByRole("tab", { name: /Changes/ }).click();
  const files = pr.getByRole("tree", { name: "Changed files" });
  await files.getByRole("treeitem", { name: "PasskeySignIn.kt" }).click();
  await expect(pr.getByRole("region", { name: /PasskeySignIn\.kt$/ })).toContainText(
    "awaitProvider",
  );

  await pr.getByRole("tab", { name: /Discussion/ }).click();
  const comments = pr.getByRole("list", { name: "Comments" });
  await expect(comments).toContainText("Decision:");
  await expect(comments).toContainText("approved these changes");
  await expect(comments).toContainText("into main · squash");
});
