import { defineConfig } from "@playwright/test";

/** Checks the finished website in a real browser. Run `npm run build` first. Uses Edge or Chrome from this computer. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 3,
  retries: 1,
  reporter: "list",
  use: { baseURL: "http://localhost:3100", channel: process.env.BROWSER_CHANNEL ?? "msedge" },
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/contact", reuseExistingServer: true, timeout: 60_000 },
});
