import { expect, test } from "@playwright/test";
import { asDemo, emailedLink, register, signIn, visit } from "./helpers";

test("registers, confirms the email, signs out and loses access", async ({ page }) => {
  const { email } = await register(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Robin");
  await expect(page.getByRole("button", { name: "Resend email" })).toBeVisible();
  const link = await emailedLink(email, "VERIFY_EMAIL");
  expect((await page.request.get(link)).ok()).toBe(true);

  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "__session")).toMatchObject({
    httpOnly: true,
    sameSite: "Lax",
  });
  await page.getByRole("button", { name: "Open account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  await visit(page, "/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);

  // The old cookie is dead on the server too, not just deleted here.
  await page.context().addCookies(cookies);
  await visit(page, "/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("explains what's wrong with a registration", async ({ page }) => {
  await visit(page, "/register");
  await page.getByLabel("Email").fill("nope");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("different");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByLabel("First name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Confirm password")).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/register/);
});

test("signs in to the page that was asked for, and rejects a wrong password", async ({ page }) => {
  await visit(page, "/journal");
  await expect(page).toHaveURL(/\/login\?next=%2Fjournal/);
  await page.getByLabel("Email").fill("demo@stillgrove.test");
  await page.getByLabel("Password").fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await asDemo(page, "/journal");
  await expect(page.getByRole("heading", { level: 1, name: "Journal" })).toBeVisible();
});

test("never redirects to another site after signing in", async ({ page }) => {
  await visit(page, "/login?next=//evil.example");
  await page.getByLabel("Email").fill("demo@stillgrove.test");
  await page.getByLabel("Password").fill("stillgrove-demo-1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("http://localhost:3210/dashboard");
});

test("resets a forgotten password without revealing who has an account", async ({
  page,
  browser,
}) => {
  const { email } = await register(page);
  const fresh = await (await browser.newContext()).newPage();
  for (const address of ["nobody@example.com", email]) {
    await visit(fresh, "/forgot-password");
    await fresh.getByLabel("Email").fill(address);
    await fresh.getByRole("button", { name: "Send reset link" }).click();
    await expect(fresh.getByRole("status")).toContainText(`If ${address} has an account`);
  }
  const link = await emailedLink(email, "PASSWORD_RESET");
  await fresh.request.get(`${link}&newPassword=new-quiet-river-8`);
  await signIn(fresh, email, "new-quiet-river-8");
  await fresh.context().close();
});
