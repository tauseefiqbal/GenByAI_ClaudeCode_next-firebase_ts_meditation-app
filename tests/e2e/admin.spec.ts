import { expect, test } from "@playwright/test";
import { asAdmin, register, signIn, visit } from "./helpers";

test("creates, publishes, edits and deletes a meditation with uploaded media", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const title = `Test Bell ${Date.now()}`;
  const slug = title.toLowerCase().replaceAll(" ", "-");
  await asAdmin(page, "/admin/meditations/new");
  await page.getByLabel("Title").fill(title);
  await expect(page.getByLabel("Slug")).toHaveValue(slug);
  await page.getByLabel("Short description").fill("A short bell.");
  await page.getByLabel("Description", { exact: true }).fill("One bell, then quiet.");
  await page.getByLabel("Thumbnail").setInputFiles("public/images/about.webp");
  await page
    .getByLabel("Audio", { exact: true })
    .setInputFiles({ name: "bell.wav", mimeType: "audio/wav", buffer: silence(30) });
  await expect(page.getByLabel("Length in seconds")).toHaveValue("30");
  await page.getByRole("switch", { name: "Published" }).click();
  await expect(page.getByRole("button", { name: "Save meditation" })).toBeEnabled();
  await page.getByRole("button", { name: "Save meditation" }).click();
  await page.waitForURL("**/admin/meditations");
  await expect(page.getByText(title)).toBeVisible();

  // A visitor finds it straight away, and hears it to the end.
  const visitor = await (await browser.newContext()).newPage();
  await visit(visitor, `/meditations/${slug}`);
  await visitor.getByRole("button", { name: "Start meditation" }).click();
  await visitor.getByRole("button", { name: "Forward 15 seconds" }).click();
  await expect(visitor.getByText("Session complete.")).toBeVisible({ timeout: 25_000 });

  await page.getByRole("link", { name: title }).first().click();
  await page.getByRole("switch", { name: "Published" }).click();
  await page.getByRole("button", { name: "Save meditation" }).click();
  await page.waitForURL("**/admin/meditations");
  expect((await visitor.goto(`/meditations/${slug}`))!.status()).toBe(404);
  await visitor.context().close();

  await page.getByRole("button", { name: `Delete ${title}` }).click();
  await page.getByRole("button", { name: "Delete meditation" }).click();
  await expect(page.getByText(`${title} was deleted.`)).toBeVisible();
});

test("creates and deletes a program and a category", async ({ page }) => {
  const id = Date.now();
  await asAdmin(page, "/admin/programs/new");
  await page.getByLabel("Title", { exact: true }).fill(`Trial ${id}`);
  await page.getByLabel("Description", { exact: true }).fill("Two days.");
  await page.getByLabel("Day title").first().fill("Begin");
  await page.getByRole("button", { name: "Save program" }).click();
  await page.waitForURL("**/admin/programs");
  await page.getByRole("button", { name: `Delete Trial ${id}` }).click();
  await page.getByRole("button", { name: "Delete program" }).click();
  await expect(page.getByText(`Trial ${id} was deleted.`)).toBeVisible();

  await visit(page, "/admin/categories");
  await page.getByRole("button", { name: /New category/ }).click();
  await page.getByLabel("Name").fill(`Cat ${id}`);
  await page.getByLabel("Description").fill("Temporary.");
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByText("Category saved.")).toBeVisible();
  await page.getByRole("button", { name: `Delete Cat ${id}` }).click();
  await page.getByRole("button", { name: "Delete category" }).click();
  await expect(page.getByText(`Cat ${id} was deleted.`)).toBeVisible();
});

test("reads contact messages", async ({ page }) => {
  await visit(page, "/contact");
  const subject = `Hello ${Date.now()}`;
  await page.getByLabel("Name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Message").fill("The rain sounds help me sleep.");
  await page.getByRole("button", { name: /Send/ }).click();
  await expect(page.getByRole("status").filter({ hasText: /./ }).first()).toBeVisible();
  await asAdmin(page, "/admin/messages");
  await expect(page.getByText(subject)).toBeVisible();
});

test("disables an account, which signs it out", async ({ page, browser }) => {
  const member = await (await browser.newContext()).newPage();
  const { email, password } = await register(member);
  await asAdmin(page, "/admin/users");
  await page.getByRole("button", { name: `Disable ${email}` }).click();
  await page.getByRole("button", { name: "Disable account" }).click();
  await expect(page.getByRole("button", { name: `Enable ${email}` })).toBeVisible({
    timeout: 20_000,
  });
  await member.goto("/dashboard");
  await expect(member).toHaveURL(/login/);
  await page.getByRole("button", { name: `Enable ${email}` }).click();
  await expect(page.getByRole("button", { name: `Disable ${email}` })).toBeVisible({
    timeout: 20_000,
  });
  await signIn(member, email, password);
  await member.context().close();
});

/** A silent 8 kHz mono WAV. */
function silence(seconds: number) {
  const size = 8000 * seconds;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(size, 40);
  return wav;
}
