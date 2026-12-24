import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { asAdmin, asDemo } from "./helpers";

const PUBLIC = [
  "/",
  "/meditations",
  "/meditations/a-kinder-voice",
  "/breathing",
  "/sleep",
  "/programs",
  "/programs/beginner-meditation-journey",
  "/exercises",
  "/exercises/five-senses-grounding",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/login",
  "/register",
  "/forgot-password",
];
const PRIVATE = ["/dashboard", "/favorites", "/history", "/journal", "/my-programs", "/settings"];
const ADMIN = [
  "/admin/dashboard",
  "/admin/meditations",
  "/admin/meditations/new",
  "/admin/programs",
  "/admin/programs/new",
  "/admin/categories",
  "/admin/users",
  "/admin/messages",
];

function watch(page: Page) {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(String(e)));
  return problems;
}

/** Every image that has started loading has finished, successfully. */
async function settled(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.images]
            .filter((i) => i.currentSrc && i.loading !== "lazy" && !i.naturalWidth)
            .map((i) => i.currentSrc),
        ),
      { timeout: 20_000 },
    )
    .toEqual([]);
}

/** Renders without errors, fits the screen, and has no detectable WCAG A/AA violations. */
async function check(page: Page, path: string, problems: string[]) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await settled(page);
  if (process.env.SHOTS) {
    // Scroll through first, so lazy images are loaded in the picture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      scrollTo(0, 0);
    });
    await settled(page);
    await page.screenshot({
      path: `${process.env.SHOTS}/${test.info().project.name}-${await page.evaluate(() => (document.documentElement.classList.contains("dark") ? "dark" : "light"))}${path.replaceAll("/", "_")}.png`,
      fullPage: true,
    });
  }
  expect
    .soft(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
      `${path} scrolls sideways`,
    )
    .toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect
    .soft(
      violations.map(
        (v) =>
          `${v.id}: ${v.nodes
            .slice(0, 4)
            .map((n) => `${n.target} ${n.any[0]?.message ?? ""}`)
            .join(" | ")}`,
      ),
      `${path} accessibility`,
    )
    .toEqual([]);
  expect.soft(problems.splice(0), `${path} console`).toEqual([]);
}

for (const path of PUBLIC) test(`page ${path}`, async ({ page }) => check(page, path, watch(page)));

test("missing pages answer 404", async ({ request }) => {
  for (const path of ["/nope", "/meditations/nope", "/programs/nope", "/exercises/nope"])
    expect((await request.get(path)).status(), path).toBe(404);
});
test("account pages", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watch(page);
  await asDemo(page);
  for (const path of PRIVATE) await check(page, path, problems);
});
test("admin pages", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watch(page);
  await asAdmin(page);
  for (const path of ADMIN) await check(page, path, problems);
});
test("dark theme", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watch(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Switch between light and dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  for (const path of ["/", "/meditations", "/meditations/a-kinder-voice", "/breathing", "/login"])
    await check(page, path, problems);
  await asDemo(page);
  for (const path of ["/dashboard", "/history", "/journal", "/settings"])
    await check(page, path, problems);
});
