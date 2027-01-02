import { defineConfig } from "@playwright/test";

/** Checks the finished website in a real browser. Run `npm run build` first. Uses Edge or Chrome from this computer. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 3,
  retries: 1,
  reporter: "list",
  // A campaign that opens by itself would cover what these tests press. It has its own test.
  use: { baseURL: "http://localhost:3100", channel: process.env.BROWSER_CHANNEL ?? "msedge", storageState: { cookies: [], origins: [{ origin: "http://localhost:3100", localStorage: [{ name: "ceva-campaign", value: '{"mark":"off"}' }] }] } },
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/contact", reuseExistingServer: true, timeout: 60_000 },
});
