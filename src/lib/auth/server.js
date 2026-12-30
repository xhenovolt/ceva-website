import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { getEnv } from "../env";

let instance;

/** Neon Auth server client, created on first use so builds work without secrets. */
export function getAuth() {
  if (!instance) {
    const env = getEnv("auth");
    instance = createNeonAuth({
      baseUrl: env.NEON_AUTH_BASE_URL,
      cookies: { secret: env.NEON_AUTH_COOKIE_SECRET },
    });
  }
  return instance;
}
