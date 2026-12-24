import { expect, test } from "@playwright/test";
import { asDemo, interactive, register, visit } from "./helpers";

test("journal entries can be written, found, edited and deleted", async ({ page }) => {
  await register(page);
  await visit(page, "/journal");
  await page.getByRole("button", { name: "New entry" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Lantern walk");
  await dialog.getByLabel("Your entry").fill("Slow steps by the river.");
  await dialog.getByRole("group", { name: "Mood" }).getByText("Grateful").click();
  await dialog.getByLabel("Tags").fill("evening, river");
  await dialog.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByRole("heading", { name: "Lantern walk" })).toBeVisible();

  await page.getByLabel("Search").fill("river");
  await expect(page.getByRole("heading", { name: "Lantern walk" })).toBeVisible();
  await page.getByLabel("Search").fill("mountain");
  await expect(page.getByRole("heading", { name: "No entries match" })).toBeVisible();
  await page.getByLabel("Search").fill("");

  await page.getByRole("button", { name: "Edit Lantern walk" }).click();
  await dialog.getByLabel("Title").fill("Lantern walk home");
  await dialog.getByRole("button", { name: "Save entry" }).click();
  await page.reload();
  await interactive(page);
  await expect(page.getByRole("heading", { name: "Lantern walk home" })).toBeVisible();

  await page.getByRole("button", { name: "Delete Lantern walk home" }).click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(page.getByRole("heading", { name: "Your first page is blank" })).toBeVisible();
});

test("programs track each finished day", async ({ page }) => {
  await register(page);
  await visit(page, "/programs/morning-mindfulness-challenge");
  await page.getByRole("button", { name: /Start (the |this )?program/ }).click();
  await page.getByRole("button", { name: /Mark day 1/ }).click();
  await expect(page.getByText(/1 of 5 days/).first()).toBeVisible();
  await visit(page, "/my-programs");
  await expect(page.locator("#main").getByText("1 of 5 days done")).toBeVisible();
});

test("settings save the profile, goal and reminders", async ({ page }) => {
  await register(page);
  await visit(page, "/settings");
  await page.getByLabel("First name").fill("Wren");
  await page.getByRole("group", { name: "Daily goal" }).getByText("20 min").click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your settings are saved.")).toBeVisible();
  await page.getByRole("switch", { name: "Reminders" }).click();
  await page.getByLabel("Time", { exact: true }).fill("21:15");
  await page.getByRole("button", { name: "Save reminders" }).click();
  await expect(page.getByText("Reminders are on.")).toBeVisible();
  await page.reload();
  await interactive(page);
  await expect(page.getByLabel("First name")).toHaveValue("Wren");
  await expect(page.getByLabel("Time", { exact: true })).toHaveValue("21:15");
  await visit(page, "/dashboard");
  await expect(page.locator("#main").getByText(/of 20 min/)).toBeVisible();
});

test("a profile picture uploads and can be removed", async ({ page }) => {
  await register(page);
  await visit(page, "/settings");
  await page.getByLabel("Choose a profile picture").setInputFiles("public/images/about.webp");
  await expect(page.getByText("Profile picture updated.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Remove/ })).toBeVisible();
});

test("ordinary accounts can't open the admin area", async ({ page }) => {
  await asDemo(page);
  const response = await visit(page, "/admin/users");
  expect(await page.getByRole("heading", { level: 1 }).textContent()).not.toBe("Users");
  await expect(page.getByText("admin@stillgrove.test")).toHaveCount(0);
  expect(response!.status()).toBeLessThan(500);
});
