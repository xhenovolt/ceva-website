import { expect, it } from "vitest";
import { getEnv } from "@/lib/env";

it("names the missing variables without showing any value", () => {
  const source = { DATABASE_URL: "postgres://secret-value", BETTER_AUTH_SECRET: "short" };
  let message = "";
  try { getEnv(source); } catch (e) { message = e.message; }
  expect(message).toContain("BETTER_AUTH_SECRET");
  expect(message).toContain("BETTER_AUTH_URL");
  expect(message).not.toContain("short");
  expect(message).not.toContain("secret-value");
});
