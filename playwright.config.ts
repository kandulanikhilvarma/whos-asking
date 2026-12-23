import { defineConfig } from "@playwright/test";

const live = process.env.SITE;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 2,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: {
    baseURL: live ?? "http://localhost:3100",
    // CI installs Playwright's own browser. At home, the Chrome that is already there will do.
    channel: process.env.CI ? undefined : "chrome",
    trace: "retain-on-failure",
    actionTimeout: 10_000,
  },
  webServer: live ? undefined : { command: "npx next start -p 3100", url: "http://localhost:3100", reuseExistingServer: true },
});
