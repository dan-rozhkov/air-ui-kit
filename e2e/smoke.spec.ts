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
  for (const name of ["Button", "Checkbox", "Input", "Select", "Menu", "Tabs"]) {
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
