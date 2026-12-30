import { expect, it } from "vitest";
import { getEnv } from "@/lib/env";

it("names the missing variables without showing any value", () => {
  let message = "";
  try {
    getEnv("auth", { NEON_AUTH_COOKIE_SECRET: "short-secret" });
  } catch (e) {
    message = e.message;
  }
  expect(message).toContain("NEON_AUTH_BASE_URL");
  expect(message).toContain("NEON_AUTH_COOKIE_SECRET");
  expect(message).not.toContain("short-secret");
});
