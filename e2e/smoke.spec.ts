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
