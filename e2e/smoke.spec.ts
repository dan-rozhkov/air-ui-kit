import { expect, type Locator, test } from "@playwright/test";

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

test("tokens page shows only the palette steps the theme has", async ({ page }) => {
  await page.goto("/");
  const swatch = page.getByTitle("--green-12", { exact: true });
  await expect(swatch).toHaveCSS("background-color", "rgb(212, 250, 215)");
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(swatch).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(swatch).toHaveCSS("box-shadow", "none");
  await expect(page.getByText("--card", { exact: true })).toBeVisible();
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
  await page.getByRole("button", { name: "New session…" }).click();
  const dialog = page.getByRole("dialog", { name: "New session" });
  await dialog.getByRole("button", { name: "Start" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Started: Fix discount rounding")).toBeVisible();
  await page.getByRole("button", { name: "New session…" }).click();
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
  await expect(page.getByRole("status")).toContainText("Claude is working");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(send).toBeDisabled();
  await expect(page.getByText("Claude is working")).toBeHidden();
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
  await page.getByRole("button", { name: "Agent: Claude" }).click();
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
  await page.getByRole("button", { name: "Invite members…" }).click();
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

test("diff names the new side over its code and marks lines that run on", async ({ page }) => {
  await page.goto("/diff");
  const view = page.getByRole("region", { name: /Changes in .*Discount\.kt$/ });
  const after = view.getByRole("table", { name: /^After: / });
  const label = view.getByText("discount-rounding (Local)");
  const labelStart = await label.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().left;
  });
  const codeStart = await after
    .getByText("package", { exact: true })
    .evaluate((el) => el.getBoundingClientRect().left);
  expect(Math.abs(labelStart - codeStart)).toBeLessThanOrEqual(2);

  // A side scrolls sideways only, so the wheel moves both sides together.
  const extra = (table: typeof after) =>
    table.evaluate((el) => {
      const side = el.parentElement!;
      return side.scrollHeight - side.clientHeight;
    });
  expect(await extra(view.getByRole("table", { name: /^Before: / }))).toBe(0);
  expect(await extra(after)).toBe(0);

  // The shadow on the edge goes once the code is scrolled to its end.
  const shade = view.locator('[data-slot="diff-more"]').last();
  await expect(shade).toHaveCSS("opacity", "1");
  await after.evaluate((el) => el.parentElement?.scrollTo({ left: 9999 }));
  await expect(shade).toHaveCSS("opacity", "0");

  const add = after.getByRole("button", { name: "Add note on line 4", exact: true });
  const box = await add.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(24);
  expect(box?.height).toBeGreaterThanOrEqual(24);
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
  expect(
    await table.evaluate((el) => el.parentElement!.scrollHeight - el.parentElement!.clientHeight),
  ).toBe(0);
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
  await page.getByRole("button", { name: "Compare next file" }).click();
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
  const card = page.getByRole("region", { name: "Claude asks for permission" });
  await expect(card.getByText("Needs approval")).toBeVisible();
  await card.getByRole("button", { name: "Deny" }).click();
  await expect(card).toBeHidden();
  await expect(page.getByText("Denied:")).toBeVisible();
});

test("permission request records the answer", async ({ page }) => {
  await page.goto("/permission");
  await page
    .getByRole("region", { name: "Claude asks for permission" })
    .getByRole("button", { name: "Allow once" })
    .click();
  await expect(page.getByText("Allowed once:")).toBeVisible();
  await expect(page.getByText("Claude: once")).toBeVisible();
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
  // Each row with the repeated name has the error under its own field.
  await expect(page.getByText("Duplicate name: NODE_ENV")).toHaveCount(2);
  for (const row of [1, 4])
    await expect(page.getByLabel(`Name, row ${row}`)).toHaveAccessibleDescription(
      "Duplicate name: NODE_ENV",
    );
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
    page.getByRole("img", { name: /^Mira Holm's AI credits: Claude 1,220 .*Junie 1,840 \(52%\)/ }),
  ).toBeVisible();
});

test("chart axes use one number format, whole labels and an even step", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "air-ui-theme",
      JSON.stringify({ state: { density: "comfortable" }, version: 1 }),
    ),
  );
  for (const [path, width] of [
    ["/chart", 1100],
    ["/usage?frame=1", 1100],
    ["/usage?frame=1", 1480],
  ] as const) {
    await page.setViewportSize({ width, height: 920 });
    await page.goto(path);
    await expect(page.locator(".recharts-cartesian-axis-tick-value").first()).toBeVisible();
    const charts = await page.getByRole("figure").evaluateAll((figures) =>
      figures.map((figure) => {
        const surface = figure.querySelector(".recharts-surface")?.getBoundingClientRect();
        const labels = [...figure.querySelectorAll(".recharts-cartesian-axis-tick-value")];
        const boxes = labels.map((label) => label.getBoundingClientRect());
        const dates = boxes.filter((_, i) => /^[A-Z][a-z]{2} \d+$/.test(labels[i]!.textContent));
        const centres = dates.map((box) => box.left + box.width / 2);
        const steps = centres.slice(1).map((x, i) => x - centres[i]!);
        return {
          cut: boxes.filter((box) => surface && box.left < surface.left - 0.5).length,
          spread: steps.length ? Math.max(...steps) - Math.min(...steps) : 0,
        };
      }),
    );
    for (const chart of charts) {
      expect(chart.cut).toBe(0);
      expect(chart.spread).toBeLessThan(1);
    }
  }
  await page.goto("/chart");
  const lines = page.getByRole("figure", { name: "Committed lines, AI and human, per week" });
  for (const label of ["4K", "8K", "12K", "16K"]) {
    await expect(lines.getByText(label, { exact: true })).toBeVisible();
  }
});

test("an agent keeps its colour on the overview, the usage reports and the chart page", async ({
  page,
}) => {
  const seen: string[] = [];
  for (const path of ["/overview?frame=1", "/usage?frame=1", "/chart"]) {
    await page.goto(path);
    const claude = page
      .locator('[data-slot="chart-legend"] li')
      .filter({ hasText: /^Claude$/ })
      .first();
    const key = claude.locator('[data-slot="chart-key"]');
    await expect(key).toBeVisible();
    seen.push(await key.evaluate((node) => getComputedStyle(node).backgroundColor));
  }
  expect(new Set(seen).size).toBe(1);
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
  { path: "/schedule", main: "Steps", side: "Step details", open: "Step details" },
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

test("a typed answer to an ask counts, and the card folds", async ({ page }) => {
  await page.goto("/inbox?frame=1");
  const ask = page.getByRole("article", { name: "Claude asked you" });
  const submit = ask.getByRole("button", { name: "Submit" });
  const other = ask.getByRole("textbox", { name: "Other answer" });
  const first = ask.getByRole("button", { name: /Once, on the order total/ });

  await first.click();
  await other.fill("  ");
  await expect(first).toHaveAttribute("aria-pressed", "false");
  await expect(submit).toBeDisabled();
  await other.fill("Round per tax rate");
  await expect(submit).toBeEnabled();
  await first.click();
  await expect(other).toHaveValue("");
  await other.fill("Round per tax rate");

  await ask.getByRole("button", { name: "Collapse question", expanded: true }).click();
  await expect(submit).toBeHidden();
  await ask.getByRole("button", { name: "Expand question", expanded: false }).click();
  await expect(other).toHaveValue("Round per tax rate");

  await submit.click();
  await expect(ask).toContainText("You answered. Claude continues.");
  await expect(
    page
      .getByRole("list", { name: "In progress" })
      .getByRole("button", { name: /Fix discount rounding/ }),
  ).toBeVisible();
});

test("an ask keeps its draft and its answer across tabs and a closed panel", async ({ page }) => {
  await page.goto("/inbox?frame=1");
  const details = page.getByRole("region", { name: "Task details" });
  const other = details.getByRole("textbox", { name: "Other answer" });
  const reopen = async () => {
    await details.getByRole("button", { name: "Close" }).click();
    await expect(details).toBeHidden();
    await page.getByRole("button", { name: "Task details" }).click();
  };
  await other.fill("Round per tax rate");
  await details.getByRole("tab", { name: /Outcomes/ }).click();
  await expect(other).toBeHidden();
  await details.getByRole("tab", { name: /Asks/ }).click();
  await expect(other).toHaveValue("Round per tax rate");
  await reopen();
  await expect(other).toHaveValue("Round per tax rate");

  await details.getByRole("button", { name: "Submit" }).click();
  await details.getByRole("tab", { name: "Workflow" }).click();
  await details.getByRole("tab", { name: /Asks/ }).click();
  await expect(details).toContainText("You answered. Claude continues.");
  await reopen();
  await expect(details).toContainText("You answered. Claude continues.");
  await expect(details.getByRole("button", { name: "Submit" })).toHaveCount(0);
  await expect(details.getByRole("definition").first()).toHaveText("In progress");
});

test("inbox groups stay folded after a look at the other scope", async ({ page }) => {
  await page.goto("/inbox?frame=1");
  const inbox = page.getByRole("region", { name: "Inbox" });
  const queued = inbox.getByRole("button", { name: /^Queued/ });
  await queued.click();
  await inbox.getByRole("radio", { name: "Following" }).click();
  await expect(queued).toHaveAttribute("aria-expanded", "true");
  await inbox.getByRole("radio", { name: "My work" }).click();
  await expect(queued).toHaveAttribute("aria-expanded", "false");
});

test("inbox Following lists its own tasks, and the task tabs show outcomes and steps", async ({
  page,
}) => {
  await page.goto("/inbox?frame=1");
  const inbox = page.getByRole("region", { name: "Inbox" });
  await inbox.getByRole("radio", { name: "Following" }).click();
  await expect(inbox.getByRole("button", { name: "Inbox 4" })).toBeVisible();
  await expect(inbox.getByRole("button", { name: /Needs you/ })).toHaveCount(0);
  await expect(inbox.getByRole("button", { name: /Paginate the orders endpoint/ })).toBeVisible();

  await page.getByRole("tab", { name: /Outcomes/ }).click();
  await expect(page.getByRole("list", { name: "Outcomes" }).getByRole("listitem")).toHaveCount(4);
  await page.getByRole("tab", { name: "Workflow" }).click();
  await expect(page.getByRole("list", { name: "Workflow steps" })).toContainText(
    "Pick the rounding ruleNeeds you",
  );
});

test("inbox rows show the owner whole and clear of the badges at every width", async ({ page }) => {
  await page.goto("/inbox?frame=1");
  const list = page.getByRole("list", { name: "Tasks" });
  const row = list.getByRole("button", { name: /Ship the cart API timeout fix/ });
  for (const density of ["compact", "comfortable"]) {
    await page.evaluate((value) => {
      document.documentElement.dataset.density = value;
    }, density);
    for (const width of [1100, 1280, 1480]) {
      await page.setViewportSize({ width, height: 900 });
      const at = `at ${width}, ${density}`;
      for (const name of ["You", "Codex", "Claude", "Gemini", "Junie", "Mira Holm"]) {
        for (const owner of await list.getByText(name, { exact: true }).all()) {
          // The name's right edge is inside its cell, which clips.
          const spare = await owner.evaluate((el) => {
            const cell = (el.parentElement as HTMLElement).getBoundingClientRect();
            return cell.right - el.getBoundingClientRect().right;
          });
          expect(spare, `${name} ${at}`).toBeGreaterThanOrEqual(0);
        }
      }
      // The text after the name has room for a few words, or is only read out.
      const text = await row.getByTitle(/Approve merging/).boundingBox();
      expect(text && (text.width <= 1 || text.width > 72), `action ${at}`).toBe(true);
      const you = await row.getByText("You", { exact: true }).boundingBox();
      const due = await row.getByText("Today").boundingBox();
      expect((you?.x ?? 0) + (you?.width ?? 0), at).toBeLessThan(due?.x ?? 0);
      await expect(row.getByTitle("Ship the cart API timeout fix")).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(row.getByText("shop-api #312", { exact: true })).toBeHidden();
});

test("the chat keeps Deny and Send inside its panel on narrow windows", async ({ page }) => {
  for (const width of [1100, 1280, 1480]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/chat?frame=1");
    const chat = page.getByRole("region", { name: "Chat", exact: true });
    const panel = await chat.boundingBox();
    const edge = (panel?.x ?? 0) + (panel?.width ?? 0);
    for (const name of ["Deny", "Send", "Create PR"]) {
      const box = await chat.getByRole("button", { name, exact: true }).boundingBox();
      expect((box?.x ?? edge) + (box?.width ?? 0), `${name} at ${width}`).toBeLessThan(edge);
    }
  }
  // The task list gives way to the open tools, and comes back when they close.
  await page.setViewportSize({ width: 1280, height: 900 });
  const tasks = page.getByRole("complementary", { name: "Tasks" });
  await expect(tasks).toBeHidden();
  await page.getByRole("button", { name: "Tools panel" }).click();
  await expect(tasks).toBeVisible();
});

test("a screen alone has one main and one h1, with the tools in it", async ({ page }) => {
  for (const [path, name] of [
    ["/inbox", "Inbox"],
    ["/chat", "Agent chat"],
    ["/new-task", "New task"],
    ["/usage", "Usage"],
  ] as const) {
    await page.goto(`${path}?frame=1`);
    const main = page.getByRole("main");
    await expect(main).toHaveCount(1);
    await expect(main).toHaveAccessibleName(name);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(main.getByRole("toolbar", { name: "Tools" })).toBeVisible();
  }
  // In the catalog the page around the iframe has both already.
  await page.goto("/inbox");
  const screen = page.frameLocator('iframe[title="Inbox screen"]');
  await expect(screen.getByRole("region", { name: "Inbox" })).toBeVisible();
  await expect(screen.getByRole("main")).toHaveCount(0);
});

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
  await expect(chat.locator("header").first()).toContainText("Needs you:");
  await expect(chat.getByRole("button", { name: /^Claude Opus 5\.5/ })).toBeVisible();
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

test("sidebar scrolls by itself under a header that stays", async ({ page }) => {
  await page.goto("/button");
  const nav = page.getByRole("navigation", { name: "Components" });
  const toggle = page.getByRole("button", { name: "Components sidebar" });
  // A short page is no longer as tall as the list beside it.
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    page.viewportSize()?.height,
  );
  const last = nav.getByRole("link", { name: "Workflow screen" });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(toggle).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1, name: "Button" })).toBeInViewport();

  await page.goto("/diff");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(toggle).toBeInViewport();
  await expect(nav.getByRole("link", { name: "Diff" })).toBeInViewport();

  // A page opened from the end of the list has its link in view.
  await page.goto("/workflows");
  await expect(last).toBeInViewport();
  await expect(
    page
      .getByRole("heading", { level: 1, name: "Workflow screen" })
      .locator('[data-slot="display-text"]'),
  ).toBeVisible();
});

test("on a phone the sidebar opens over the page and the page fits", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/button");
  const nav = page.getByRole("navigation", { name: "Components" });
  const toggle = page.getByRole("button", { name: "Components sidebar" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await expect(page.getByText("concept, not affiliated")).toBeVisible();
  const fits = () =>
    page.evaluate(() =>
      [document.documentElement, ...document.querySelectorAll("header, main, main section")].every(
        (el) => el.scrollWidth <= el.clientWidth + 1,
      ),
    );
  expect(await fits()).toBe(true);

  // Opened, it stays open after a reload, until a page is picked or Escape.
  await toggle.click();
  await page.reload();
  await expect(nav.getByRole("group", { name: "Density" })).toBeVisible();
  // The page keeps its width under the list and takes no focus.
  expect((await page.locator("main").boundingBox())?.width).toBe(390);
  await expect(page.locator("main")).toHaveAttribute("inert");
  await nav.getByRole("link", { name: "Table", exact: true }).click();
  await expect(nav).toBeHidden();
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  await expect(page.getByRole("table", { name: "Automation runs" })).toBeVisible();
  expect(await fits()).toBe(true);
  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();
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
  await form.getByRole("button", { name: "Model: Opus 5.5" }).click();
  await page.getByRole("menuitem", { name: "Sonnet 5.5" }).click();
  await expect(form.getByRole("button", { name: "Model: Sonnet 5.5" })).toBeVisible();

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
  await expect(page.getByRole("img", { name: "Stopped" })).toBeVisible();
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

test("timeline screen shows the steps as a list and as a board", async ({ page }) => {
  await page.goto("/schedule?frame=1");
  const steps = page.getByRole("region", { name: "Steps", exact: true });
  const details = page.getByRole("region", { name: "Step details" });

  await steps.getByRole("radio", { name: "List" }).click();
  await expect(steps.getByRole("list", { name: "Steps today" }).getByRole("listitem")).toHaveCount(
    13,
  );
  await steps.getByRole("button", { name: /Check the delay email copy/ }).click();
  await expect(details).toContainText("Can the three delay emails go out with this copy?");
  await expect(details).toContainText("shop-api #298");

  await steps.getByRole("radio", { name: "Board" }).click();
  const column = steps.getByRole("region", { name: "Needs you" });
  await expect(column.getByRole("button", { name: /delay email copy/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await column.getByRole("button", { name: /Let Codex run Gradle in Docker/ }).click();
  await expect(details).toContainText("Started: Let Codex run Gradle in Docker");
  await expect(details).toContainText("No pull request yet");
  await details
    .getByRole("region", { name: "Codex asks for permission" })
    .getByRole("button", { name: "Allow once" })
    .click();
  await expect(
    steps.getByRole("region", { name: "In progress" }).getByRole("button", { name: /Docker/ }),
  ).toBeVisible();
});

test("timeline screen keeps answers and a denied command", async ({ page }) => {
  await page.goto("/schedule?frame=1");
  const steps = page.getByRole("region", { name: "Steps", exact: true });
  const details = page.getByRole("region", { name: "Step details" });
  const status = details.getByRole("definition").first();
  await steps.getByRole("radio", { name: "Board" }).click();
  const keys = steps.getByRole("button", { name: /Rotate the payments API keys/ });
  const docker = steps.getByRole("button", { name: /Let Codex run Gradle in Docker/ });

  await keys.click();
  await expect(status).toHaveText("Needs you");
  await expect(details).toContainText("Which window should I take to rotate the staging keys?");
  await details.getByRole("textbox", { name: "Other answer" }).fill("Friday at noon");

  await docker.click();
  await details.getByRole("button", { name: "Deny" }).click();
  await expect(status).toHaveText("Stopped");
  await expect(steps.getByRole("region", { name: "Stopped" })).toContainText("Docker");

  await keys.click();
  await expect(details.getByRole("textbox", { name: "Other answer" })).toHaveValue(
    "Friday at noon",
  );
  await details.getByRole("button", { name: "Submit" }).click();
  await docker.click();
  await expect(status).toHaveText("Stopped");
  await expect(details.getByRole("button", { name: "Allow once" })).toHaveCount(0);
  await keys.click();
  await expect(status).toHaveText("Queued");
  await expect(details).toContainText("You answered. Junie continues.");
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

test("review screen takes a typed answer and keeps one status per task", async ({ page }) => {
  await page.goto("/review?frame=1");
  const task = page.getByRole("region", { name: "Task", exact: true });
  await expect(task.getByRole("definition").first()).toHaveText("Needs you");
  await task.getByRole("textbox", { name: "Other answer" }).fill("Shorten the first email");
  await task.getByRole("button", { name: "Submit" }).click();
  await task.getByRole("tab", { name: "Workflow" }).click();
  await task.getByRole("tab", { name: /Asks/ }).click();
  await expect(task).toContainText("You answered. Claude continues.");
  await expect(task.getByRole("definition").first()).toHaveText("In progress");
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

test("overview screen opens the project's tasks and files", async ({ page }) => {
  await page.goto("/overview?frame=1");
  const project = page.getByRole("region", { name: "Project" });
  await project.getByRole("radio", { name: "Tasks 13" }).click();
  const tasks = project.getByRole("table", { name: "Open tasks" });
  await expect(tasks.getByRole("row")).toHaveCount(14); // 13 tasks and the header
  await expect(
    tasks.getByRole("row", { name: /Email buyers when an order is delayed/ }),
  ).toContainText("Needs you");
  await expect(project.getByRole("button", { name: /^Widgets/ })).toHaveCount(0);

  await project.getByRole("radio", { name: "Files" }).click();
  await expect(tasks).toHaveCount(0);
  await expect(
    project.getByRole("tree", { name: "Project files" }).getByRole("treeitem", {
      name: "Discount.kt",
    }),
  ).toBeVisible();

  await project.getByRole("radio", { name: "Overview" }).click();
  await expect(project.getByRole("region", { name: "Needs you", exact: true })).toHaveCount(1);
  await expect(project.getByRole("region", { name: "Needs you list" })).toBeVisible();
});

test("overview merge card takes a typed answer and gives its title the menu's room", async ({
  page,
}) => {
  await page.goto("/overview?frame=1");
  const card = page.getByRole("article", { name: "Merge shop-api #312 into main" });
  const submit = card.getByRole("button", { name: "Submit" });
  await expect(submit).toBeDisabled();
  await card.getByRole("textbox", { name: "Other answer" }).fill("Merge after the release");
  await expect(submit).toBeEnabled();

  // The hidden menu sits on the badge, not beside it, and shows in its place on hover.
  await page.mouse.move(0, 0);
  const badge = await card.getByText("Today", { exact: true }).boundingBox();
  const menu = card.getByRole("button", { name: "Merge approval widget options" });
  const button = await menu.boundingBox();
  if (!badge || !button) throw new Error("The card's header is not on screen");
  expect(button.x).toBeLessThan(badge.x + badge.width);
  await card.hover();
  await expect(menu).toHaveCSS("opacity", "1");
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

test("routine screen: list selection, one header line, numbers and the narrow layout", async ({
  page,
}) => {
  await page.goto("/routines?frame=1");
  const list = page.getByRole("region", { name: "Routines" });
  const background = (name: RegExp) =>
    list.getByRole("button", { name }).evaluate((el) => getComputedStyle(el).backgroundColor);
  // The open routine is grey until the list has focus, like the other lists.
  const unfocused = await background(/^Issue triage/);
  await list.getByRole("button", { name: /^Issue triage/ }).focus();
  expect(await background(/^Issue triage/)).not.toBe(unfocused);

  await expect(page.getByRole("region", { name: "Total runs" })).toHaveText("Total runs130");
  await expect(page.getByRole("region", { name: "Average time" })).toHaveText("Average time3m 40s");
  const runs = page.getByRole("complementary", { name: "Runs" });
  await expect(runs.getByRole("img", { name: "Stopped" }).first()).toHaveAttribute(
    "data-status",
    "stopped",
  );

  // The three columns start on one line, and the runs give up room before the steps.
  const steps = page.getByRole("list", { name: "Actions", exact: true });
  for (const width of [1100, 1280, 1480]) {
    await page.setViewportSize({ width, height: 860 });
    const middles = await Promise.all(
      [
        list.getByRole("heading", { name: "Routines" }),
        page.getByRole("heading", { name: "Issue triage" }),
        runs.getByText("Runs as", { exact: true }).first(),
      ].map(async (part) => {
        const box = await part.boundingBox();
        return box ? box.y + box.height / 2 : 0;
      }),
    );
    expect(Math.max(...middles) - Math.min(...middles), `at ${width}`).toBeLessThanOrEqual(1);
    expect((await steps.boundingBox())?.width, `at ${width}`).toBeGreaterThan(370);
    await expect(runs.getByRole("img", { name: "Waiting for you" })).toBeInViewport();
  }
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
  // Every file is coloured by its language, the config file too.
  for (const [file, word] of [
    ["application.conf", "currency"],
    ["build.gradle.kts", "testImplementation"],
    ["Discount.kt", "package"],
  ] as const) {
    await files
      .getByRole("treeitem", { name: new RegExp(file) })
      .last()
      .getByText(file)
      .click();
    await expect(
      editor.getByRole("table", { name: /^After: / }).getByText(word, { exact: true }),
    ).toHaveClass(/text-syntax-/);
  }

  const totals = files.getByRole("treeitem", { name: /CartTotals\.kt/ });
  await expect(totals).toContainText("not viewed");
  await totals.getByText("CartTotals.kt").click();
  await expect(totals).toHaveAttribute("aria-selected", "true");
  await expect(totals).not.toContainText("not viewed");
  await expect(review).toContainText("5 files · 4 viewed");
  await expect(editor).toContainText("Code review: CartTotals.kt");

  // With notes, Finish is a link to the session; with none, a disabled button.
  const finish = review.getByRole("link", { name: "Finish & attach comments" });
  const finishOff = review.getByRole("button", { name: "Finish & attach comments" });
  await expect(finish).toHaveAttribute("href", "/chat?frame=1");
  await review.getByRole("button", { name: "Cancel" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Discard the code review?" });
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
  await editor.getByRole("button", { name: "Add note", exact: true }).click();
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

  await expect(chat.getByRole("list", { name: "Messages" })).toContainText(
    "“Touches payments?” sends those patches to “Security review”",
  );
  await expect(canvas.getByRole("button", { name: "Touches payments?" })).toHaveAttribute(
    "title",
    "Touches payments?",
  );

  // Selecting another step moves the settings and the chat context with it.
  await canvas.getByRole("button", { name: "Watch the error rate" }).click();
  await expect(settings.getByRole("heading", { name: "Watch the error rate" })).toBeVisible();
  await expect(settings.getByRole("combobox", { name: "On fail, return to" })).toHaveText(/Patch/);
  await expect(chat.getByRole("textbox", { name: "Message" })).toHaveAttribute(
    "placeholder",
    "Ask about or change “Watch the error rate”…",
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

  // It opens at a zoom where the titles read; one press shows the whole journey.
  const level = async () =>
    Number.parseInt((await review.getByLabel("Zoom level").textContent()) ?? "", 10);
  await expect.poll(level).toBeGreaterThanOrEqual(90);
  await expect(canvas.getByRole("button", { name: /^Welcome, / })).toBeInViewport();
  // Tab brings a screen that sits off the canvas into view.
  const last = canvas.getByRole("button", { name: /^My issues, / });
  await expect(last).not.toBeInViewport();
  await canvas.focus();
  for (let i = 0; i < 40 && !(await last.evaluate((el) => el === document.activeElement)); i++)
    await page.keyboard.press("Tab");
  await expect(last).toBeInViewport({ ratio: 1 });
  await review.getByRole("button", { name: "Fit the journey" }).click();
  await expect.poll(level).toBeLessThan(60);
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("toolbar", { name: "Tools" })).toBeVisible();

  // Zoomed out, the button that hides the states still takes a press 11px off its centre.
  const hide = canvas.getByRole("button", { name: "Hide Workspace form" });
  await expect
    .poll(() =>
      hide.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const at = document.elementFromPoint(box.x + box.width / 2, box.bottom - 20);
        return at?.closest("button") === el;
      }),
    )
    .toBe(true);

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
  // It opens on the selected screen at a zoom where the names read; one press shows it all.
  const percent = async () =>
    Number.parseInt((await canvas.getByLabel("Zoom level").textContent()) ?? "", 10);
  await expect.poll(percent).toBeGreaterThanOrEqual(90);
  await expect(canvas.getByRole("button", { name: /^Remaining budget/ })).toBeInViewport({
    ratio: 1,
  });
  await canvas.getByRole("button", { name: "Fit the map" }).click();
  await expect.poll(percent).toBeLessThan(60);
  await expect(canvas.getByRole("button", { name: /^Overview, Overview/ })).toBeInViewport({
    ratio: 1,
  });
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
  await map.getByRole("button", { name: "App: Buddy iOS" }).click();
  await page.getByRole("menuitem", { name: /Origin/ }).click();
  await expect(map).toContainText("18 screens · 7 runs");
  await expect(details.getByRole("heading", { level: 2 })).toHaveText("Transactions");
  await details.getByRole("button", { name: "Close screen" }).click();
  await expect(details).toHaveCount(0);
});

test("pull request screen shows the merged PR across its tabs", async ({ page }) => {
  await page.goto("/pull-request?frame=1");
  const pr = page.getByRole("region", { name: "Pull request" });
  await expect(pr.getByRole("heading", { level: 2 })).toHaveText(
    "feat: passkey sign-in for web, iOS and Android #496",
  );

  const details = pr.getByRole("complementary", { name: "Details" });
  await expect(details).toContainText("Reviewers");
  await expect(details).toContainText("+934−37");

  // The checks are one line; the list opens on demand.
  const checks = pr.getByRole("region", { name: "Checks" });
  await expect(checks).toContainText("All 9 checks passed");
  await checks.getByRole("button", { name: "Show checks" }).click();
  await expect(checks.locator("[data-state=passed]")).toHaveCount(9);
  await expect(pr.getByRole("region", { name: "Reading guide" })).toContainText(
    "packages/auth/webauthn.ts",
  );

  await pr.getByRole("tab", { name: /Evidence/ }).click();
  const captures = pr.getByRole("list", { name: "Captures" }).getByRole("listitem");
  await expect(captures).toHaveCount(6);
  // Every picture is drawn, from one made-up app; the last tile stands for the rest.
  await expect(captures.getByRole("img", { name: /Face ID/ })).toBeVisible();
  await expect(captures.getByRole("img", { name: /new passkey is saved/ })).toBeVisible();
  await expect(captures.getByRole("img", { name: /code sent by email/ })).toBeVisible();
  await expect(captures.getByRole("img", { name: /a passkey for each device/ })).toBeVisible();
  await expect(
    captures.last().getByRole("img", { name: "Shop home after signing in" }),
  ).toBeVisible();
  await expect(captures.last()).toContainText("+43");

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

test("avatar initials pass contrast in both themes, one letter at 20px", async ({ page }) => {
  await page.goto("/avatar");
  await expect(page.getByText("M", { exact: true }).first()).toBeVisible();
  for (const theme of ["dark", "light"]) {
    await page.evaluate((name) => {
      document.documentElement.dataset.theme = name;
    }, theme);
    const ratios = await page
      .getByRole("list", { name: /Sam Reed$/ })
      .getByRole("listitem")
      .filter({ hasNotText: "+" })
      .evaluateAll((items) =>
        items.map((item) => {
          const style = getComputedStyle(item.firstElementChild!);
          const light = (color: string) => {
            const [r, g, b] = color
              .match(/[\d.]+/g)!
              .slice(0, 3)
              .map((v) => Number(v) / 255)
              .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
          };
          return (light(style.color) + 0.05) / (light(style.backgroundColor) + 0.05);
        }),
      );
    expect(ratios).toHaveLength(4);
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
  }
});

test("a pending button shows a spinner and keeps its width and name", async ({ page }) => {
  await page.goto("/button");
  const start = page.getByRole("button", { name: "Start session" });
  const before = await start.boundingBox();
  await start.press("Enter");
  await expect(start).toHaveAttribute("data-pending", "");
  const ring = await start.evaluate((node) => {
    const { content, animationName, borderTopColor, borderLeftColor } = getComputedStyle(
      node,
      "::after",
    );
    return { shown: content !== "none", animationName, open: borderTopColor !== borderLeftColor };
  });
  expect(ring).toEqual({ shown: true, animationName: "spin", open: true });
  expect((await start.boundingBox())?.width).toBe(before?.width);
  await expect(start).not.toHaveAttribute("data-pending");
});

test("indeterminate progress without motion fills only a part of the track", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/progress");
  const section = page.locator("section", {
    has: page.getByRole("heading", { name: "Running, length unknown" }),
  });
  const bar = section.getByRole("progressbar", { name: "Indexing" });
  const { track, fill } = await bar.evaluate((node) => {
    const indicator = node.querySelector('[data-slot="progress-indicator"]')!;
    return {
      track: indicator.parentElement!.getBoundingClientRect().width,
      fill: indicator.getBoundingClientRect().width,
    };
  });
  expect(fill / track).toBeCloseTo(1 / 3, 1);
});

test("permission request's command toggle names what it does next", async ({ page }) => {
  await page.goto("/permission");
  await page.getByRole("button", { name: "Show full command" }).click();
  await page.getByRole("button", { name: "Hide full command" }).click();
  await expect(page.getByRole("button", { name: "Show full command" })).toBeVisible();
});

test("small controls take a press 11px away from their centre", async ({ page }) => {
  // The corners of a 24px area, short of its edge.
  const reaches = async (target: Locator) => {
    await target.scrollIntoViewIfNeeded();
    return target.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      return [
        [0, -11],
        [0, 11],
        [-11, 0],
        [11, 0],
      ].every(([dx, dy]) => node.contains(document.elementFromPoint(x + dx!, y + dy!)));
    });
  };
  for (const [path, role, name] of [
    ["/chip", "button", "Remove autobuild-qa"],
    ["/invite", "button", "Remove Tomás Rey"],
    ["/table", "button", "Credits"],
    ["/table", "checkbox", "Select all rows"],
    ["/banner", "button", "Resume"],
    ["/radio", "radio", "Push to the source branch"],
    ["/switch", "switch", /Failure emails/],
  ] as const) {
    await page.goto(path);
    expect(await reaches(page.getByRole(role, { name })), `${path} ${name}`).toBe(true);
  }
});

test("select offers several models", async ({ page }) => {
  await page.goto("/select");
  await page.getByRole("combobox", { name: "Model" }).click();
  await expect(page.getByRole("option")).toHaveText(["Opus 5.5", "Sonnet 5.5", "Haiku 5.5"]);
});

test("prompt file menu starts with its first option, without an empty row", async ({ page }) => {
  await page.goto("/prompt");
  await page.getByRole("textbox", { name: "Message to the agent" }).click();
  await page.keyboard.type("Fix @");
  const first = page.getByRole("option").first();
  await expect(first).toBeVisible();
  await expect(page.getByText("No matches")).toBeHidden();
  await page.keyboard.type("zzz");
  await expect(page.getByText("No matches")).toBeVisible();
});

test("gantt bars are as wide as their time and finished steps end before now", async ({ page }) => {
  for (const path of ["/gantt", "/overview?frame=1", "/schedule?frame=1"]) {
    await page.goto(path);
    const steps = page.getByRole("region", { name: "Steps today" });
    await expect(steps.getByText("3:10 PM", { exact: true })).toBeVisible();
    const box = async (name: RegExp) =>
      (await steps.getByRole("button", { name }).locator('[data-slot="gantt-bar"]').boundingBox())!;
    const hour = await box(/^Read the cart tests, Done, 12:00 PM to 1:00 PM/);
    const patch = await box(/^Patch the rounding in Discount.kt, Done, 1:50 PM to 3:05 PM/);
    expect(patch.width / hour.width).toBeCloseTo(75 / 60, 1);
    const now = (await steps.locator('[data-slot="gantt-now"]').boundingBox())!;
    expect(patch.x + patch.width).toBeLessThan(now.x);
  }
  // A title cut in the list reads in full on hover.
  await expect(
    page.getByRole("region", { name: "Steps today" }).getByTitle("Read the cart tests").first(),
  ).toBeVisible();
});

test("timeline screen points to bars out of view and brings one in", async ({ page }) => {
  await page.goto("/schedule?frame=1");
  const steps = page.getByRole("region", { name: "Steps today" });
  const row = steps.getByRole("button", {
    name: /^Rotate the payments API keys, Needs you, 4:20 PM/,
  });
  // The hours beside the now label stay on the scale.
  for (const hour of ["3:00 PM", "3:10 PM", "3:30 PM"])
    await expect(steps.getByText(hour, { exact: true }).first()).toBeVisible();
  const pointer = row.locator('[data-slot="gantt-offscreen"]');
  await expect(pointer).toHaveText("4:20 PM");
  await row.click();
  await expect(pointer).toHaveCount(0);
  await expect(row.locator('[data-slot="gantt-bar"]')).toBeInViewport({ ratio: 0.9 });
});

test("chip picker is named by its value first and opens inside the window", async ({ page }) => {
  await page.goto("/chip-picker");
  const chip = page.getByRole("button", { name: "Codex Who reproduces the issue" });
  await chip.click();
  const search = page.getByRole("combobox", { name: "Search members" });
  const popup = page.locator('[data-slot="combobox-content"]');
  await expect(search).toBeVisible();
  await expect
    .poll(async () => Math.round((await popup.boundingBox())!.x - (await chip.boundingBox())!.x))
    .toBe(0);
  await page.keyboard.press("Escape");
  // With no room to the right, the list moves left instead of leaving the window.
  await page.addStyleTag({
    content:
      'section:first-of-type [data-slot="combobox-trigger"] { position: fixed; right: 8px; top: 80px }',
  });
  await chip.click();
  await expect(search).toBeVisible();
  const { width } = page.viewportSize()!;
  await expect
    .poll(async () => {
      const list = (await popup.boundingBox())!;
      return list.x + list.width;
    })
    .toBeLessThanOrEqual(width);
});

test("icons and text of one block start on the same line", async ({ page }) => {
  const left = async (target: Locator) => Math.round((await target.boundingBox())!.x);
  for (const density of ["compact", "comfortable"]) {
    await page.goto("/menu");
    await page
      .getByRole("button", { name: density === "compact" ? "Compact" : "Comfortable" })
      .click();
    expect(
      await left(page.getByRole("button", { name: "Session actions" }).locator("svg")),
      density,
    ).toBe(await left(page.getByText("Nothing chosen yet")));
    await page.goto("/button");
    expect(await left(page.getByRole("button", { name: "Search" }).locator("svg")), density).toBe(
      await left(page.getByRole("button", { name: "Run" })),
    );
    await page.goto("/gantt");
    const steps = page.getByRole("region", { name: "Steps today" });
    expect(await left(steps.getByText("Step", { exact: true }).locator("svg"))).toBe(
      await left(steps.getByRole("button").first().locator("svg").first()),
    );
    await page.goto("/review-card");
    const card = page.getByRole("article", { name: "Merge shop-api #312 into main" });
    expect(await left(card.locator("header svg").first()), density).toBe(
      await left(card.getByRole("heading")),
    );
    await page.goto("/step-flow");
    const flow = page.getByRole("list", { name: "Actions" });
    expect(await left(flow.getByText("Clear fix", { exact: true })), density).toBe(
      await left(flow.getByRole("button", { name: "Review and choose one outcome" })),
    );
  }
});

test("lines on a card use the popup border, and a table on a panel the separator", async ({
  page,
}) => {
  const line = (target: Locator) =>
    target.evaluate((node) => {
      const probe = document.body.appendChild(document.createElement("i"));
      const token = (name: string) => {
        probe.style.color = `var(${name})`;
        return getComputedStyle(probe).color;
      };
      const color = getComputedStyle(node).borderBottomColor;
      const name = ["--separator", "--popup-border"].find((key) => token(key) === color);
      probe.remove();
      return name;
    });
  await page.goto("/review?frame=1");
  const row = page.getByRole("table", { name: "Emails" }).getByRole("row").first();
  expect(await line(row)).toBe("--popup-border");
  expect(await line(page.getByRole("article").locator("header"))).toBe("--popup-border");
  await page.goto("/table");
  expect(
    await line(page.getByRole("table", { name: "Automation runs" }).getByRole("row").first()),
  ).toBe("--separator");
});

test("a disabled section is muted as a whole, and a failed toast has an icon", async ({ page }) => {
  await page.goto("/accordion");
  const section = page.getByRole("button", { name: /Notifications/ });
  const colors = await section.evaluate((node) =>
    [node, node.querySelector("svg")!, node.lastElementChild!].map(
      (el) => getComputedStyle(el).color,
    ),
  );
  expect(new Set(colors).size).toBe(1);
  await page.goto("/toast");
  await page.getByRole("button", { name: "Automation failed" }).click();
  await expect(page.locator('[data-slot="toast"] svg.text-error')).toBeVisible();
});

test("task titles read in full on hover", async ({ page }) => {
  await page.goto("/tasks");
  await expect(
    page
      .getByRole("option", { name: /Create cloud environment/ })
      .getByTitle("Create cloud environment"),
  ).toBeVisible();
});

test("wide examples stay inside their card on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const path of ["/toolbar", "/badge", "/segmented", "/gantt", "/table"]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    const wide = await page
      .getByRole("main")
      .locator("section:has(> h2)")
      .evaluateAll((cards) => cards.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
    expect(wide, path).toBe(0);
  }
});

test("selected and filled marks stand out from the panel at 3:1", async ({ page }) => {
  const ratio = (target: Locator) =>
    target.evaluate((node) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--panel)";
      const light = (color: string) => {
        const [r, g, b] = color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map((v) => Number(v) / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
      };
      const mark = light(getComputedStyle(node).backgroundColor);
      const panel = light(getComputedStyle(probe).color);
      probe.remove();
      return Math.max(mark, panel) / Math.min(mark, panel);
    });
  for (const [path, find] of [
    ["/tabs", () => page.locator('[data-variant="line"] [data-slot="tabs-indicator"]')],
    ["/checkbox", () => page.getByRole("checkbox", { checked: true }).first()],
    ["/radio", () => page.getByRole("radio", { checked: true }).first()],
    ["/switch", () => page.getByRole("switch", { checked: true }).first()],
    ["/gantt", () => page.locator('[data-slot="gantt-now"]').first()],
    [
      "/meter",
      () =>
        page
          .getByRole("meter", { name: "Project credits" })
          .locator('[data-slot="meter-indicator"]'),
    ],
  ] as const) {
    await page.goto(path);
    for (const theme of ["dark", "light"]) {
      await page.evaluate((name) => {
        document.documentElement.dataset.theme = name;
      }, theme);
      await expect
        .poll(() => ratio(find()), { message: `${path} ${theme}` })
        .toBeGreaterThanOrEqual(3);
    }
  }
});
