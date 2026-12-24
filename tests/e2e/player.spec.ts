import { expect, test } from "@playwright/test";
import { asDemo, interactive, register, visit } from "./helpers";

test("searches, filters and pages through the catalogue", async ({ page, isMobile }) => {
  await visit(page, "/meditations");
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByLabel("Search meditations").fill("rain");
  await expect(page).toHaveURL(/q=rain/);
  await expect(page.getByRole("heading", { name: "Rain on a Tin Roof" })).toBeVisible();
  await page.getByLabel("Search meditations").fill("zzzz");
  await expect(page.getByRole("heading", { name: "Rain on a Tin Roof" })).toBeHidden();
  await visit(page, "/meditations");
  if (isMobile) await page.getByRole("button", { name: /Filters/ }).click();
  await page.getByLabel("Category").selectOption({ label: "Sleep Meditation" });
  await expect(page).toHaveURL(/category=sleep-meditation/);
  await expect(page.getByRole("heading", { name: "Drifting Off" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "First Quiet Minutes" })).toBeHidden();
});

test("plays, seeks and keeps playing between pages", async ({ page, isMobile }) => {
  await visit(page, "/meditations/a-kinder-voice");
  await page.getByRole("button", { name: "Start meditation" }).click();
  const full = page.getByRole("dialog");
  await expect(full.getByRole("button", { name: "Pause" })).toBeVisible();
  const position = full.getByRole("slider", { name: "Playback position" });
  await expect
    .poll(async () => Number(await position.getAttribute("aria-valuenow")))
    .toBeGreaterThan(1);
  const before = Number(await position.getAttribute("aria-valuenow"));
  await full.getByRole("button", { name: "Forward 15 seconds" }).click();
  await expect
    .poll(async () => Number(await position.getAttribute("aria-valuenow")))
    .toBeGreaterThanOrEqual(before + 15);

  await full.getByRole("button", { name: "Minimize" }).click();
  const mini = page.getByRole("region", { name: "Audio player" });
  await expect(mini.getByRole("button", { name: "Pause" })).toBeVisible();
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("navigation", { name: "Mobile" })
      .getByRole("link", { name: "Programs" })
      .click();
  } else
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Programs" })
      .click();
  await expect(page).toHaveURL(/programs/);
  await expect(mini.getByRole("button", { name: "Pause" })).toBeVisible();
  await mini.getByRole("button", { name: "Pause" }).click();
  await expect(mini.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await mini.getByRole("button", { name: "Stop and close player" }).click();
  await expect(mini).toBeHidden();
});

test("records what was listened to, offers to resume, and counts the play", async ({ page }) => {
  await register(page);
  await expect(page.getByText("Finish a session to start one")).toBeVisible();
  await visit(page, "/meditations/steady-ground");
  await page.getByRole("button", { name: "Start meditation" }).click();
  const full = page.getByRole("dialog");
  const position = full.getByRole("slider", { name: "Playback position" });
  await expect
    .poll(async () => Number(await position.getAttribute("aria-valuenow")), { timeout: 20_000 })
    .toBeGreaterThan(5);
  await full.getByRole("button", { name: "Forward 15 seconds" }).click();
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/activity") &&
      r.request().postData()?.includes('"final":true') === true,
  );
  await full.getByRole("button", { name: "Stop" }).click();
  expect((await saved).status()).toBe(200);
  await visit(page, "/history");
  await expect(page.getByRole("link", { name: "Steady Ground" })).toBeVisible();
  await expect(page.getByText("Not finished")).toBeVisible();
  await expect(page.getByRole("button", { name: /Resume/ })).toBeVisible();
});

test("saves and removes favorites", async ({ page }) => {
  await visit(page, "/meditations/a-kinder-voice");
  await page.getByRole("button", { name: "Add to favorites" }).click();
  await expect(page.getByText("Sign in to save favorites.")).toBeVisible();

  await register(page);
  await visit(page, "/meditations/a-kinder-voice");
  await page.getByRole("button", { name: "Add to favorites" }).click();
  await expect(page.getByText("Added to your favorites.")).toBeVisible();
  await visit(page, "/favorites");
  await expect(page.getByRole("heading", { name: "A Kinder Voice" })).toBeVisible();
  await page.getByRole("button", { name: "Favorite A Kinder Voice" }).click();
  await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
  await page.reload();
  await interactive(page);
  await expect(page.getByRole("heading", { name: "No favorites yet" })).toBeVisible();
});

test("breathing guide counts, pauses, resumes and resets", async ({ page }) => {
  await visit(page, "/breathing");
  const guide = page.getByRole("region", { name: "Breathing guide" });
  await page.getByText("4-7-8 Breathing").first().click();
  await guide.getByRole("button", { name: "Start" }).click();
  await expect(guide.getByText(/Breathe in/).first()).toBeVisible();
  await expect(guide.getByText(/Hold/).first()).toBeVisible();
  await guide.getByRole("button", { name: "Pause" }).click();
  await guide.getByRole("button", { name: "Resume" }).click();
  await guide.getByRole("button", { name: "Reset" }).click();
  await expect(guide.getByRole("button", { name: "Start" })).toBeVisible();
});

test("dashboard shows the account's own activity", async ({ page }) => {
  await asDemo(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sam");
  await expect(page.locator("dt", { hasText: "Total minutes" }).locator("+ dd")).not.toHaveText(
    "0",
  );
  await page.getByText("View as table").first().click();
  await expect(page.getByRole("table").first()).toBeVisible();
  await page.getByText("Weekly", { exact: true }).click();
  await page.getByText("Monthly", { exact: true }).click();
});
