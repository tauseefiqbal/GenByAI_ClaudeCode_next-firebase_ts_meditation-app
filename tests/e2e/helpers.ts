import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export const PASSWORD = "stillgrove-demo-1"; // Emulator-only demo accounts, created by the seed script.
const AUTH = "http://127.0.0.1:9095";

export async function signIn(page: Page, email: string, password = PASSWORD, next = "/dashboard") {
  await visit(page, `/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`**${next}`);
}
export const asDemo = (page: Page, next?: string) =>
  signIn(page, "demo@stillgrove.test", PASSWORD, next);
export const asAdmin = (page: Page, next = "/admin/dashboard") =>
  signIn(page, "admin@stillgrove.test", PASSWORD, next);

/** Opens a page and waits until it has finished streaming and React handles its controls. */
export async function visit(page: Page, path: string) {
  const response = await page.goto(path);
  await interactive(page);
  return response;
}
export const interactive = (page: Page) =>
  page.waitForFunction(() => {
    if (document.querySelector('div[hidden][id^="S:"]')) return false;
    const controls = [...document.querySelectorAll("#main button, #main input")];
    return controls.every((el) => Object.keys(el).some((key) => key.startsWith("__reactProps")));
  });

/** Registers through the real form, so tests that change data never share an account. */
export async function register(page: Page) {
  const email = `e2e-${randomUUID()}@example.com`;
  const password = "quiet-river-7";
  await visit(page, "/register");
  await page.getByLabel("First name").fill("Robin");
  await page.getByLabel("Last name").fill("Vale");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");
  return { email, password };
}

/** The Auth emulator lists the emails it would have sent. */
export async function emailedLink(email: string, type: "PASSWORD_RESET" | "VERIFY_EMAIL") {
  let link: string | undefined;
  await expect
    .poll(async () => {
      const response = await fetch(`${AUTH}/emulator/v1/projects/demo-stillgrove/oobCodes`);
      const { oobCodes } = (await response.json()) as {
        oobCodes: { email: string; requestType: string; oobLink: string }[];
      };
      link = oobCodes.findLast((c) => c.email === email && c.requestType === type)?.oobLink;
      return Boolean(link);
    })
    .toBe(true);
  return link!;
}
