import { defineConfig, devices } from "@playwright/test";

/** Needs the seeded emulators. `npm run test:e2e` starts them, seeds them and then runs this. */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/warm-up.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3210",
    // PLAYWRIGHT_CHANNEL=chrome (or msedge) uses the installed browser instead of a downloaded one.
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /(pages|player)\.spec\.ts/ },
  ],
  webServer: {
    // A production build with emulator settings, kept apart from the normal .next folder.
    command:
      "node --env-file=.env.e2e node_modules/next/dist/bin/next build && node --env-file=.env.e2e node_modules/next/dist/bin/next start -p 3210",
    env: { NEXT_DIST_DIR: ".next-e2e" },
    url: "http://localhost:3210/about",
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
  },
});
