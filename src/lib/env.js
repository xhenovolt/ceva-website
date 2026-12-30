import { z } from "zod";

const groups = {
  database: z.object({ DATABASE_URL: z.string().min(1) }),
  auth: z.object({
    NEON_AUTH_BASE_URL: z.url(),
    NEON_AUTH_COOKIE_SECRET: z.string().min(32),
  }),
  storage: z.object({
    AWS_ACCESS_KEY_ID: z.string().min(1),
    AWS_SECRET_ACCESS_KEY: z.string().min(1),
    AWS_ENDPOINT_URL_S3: z.url(),
    AWS_REGION: z.string().min(1),
  }),
  ai: z.object({
    NEON_AI_GATEWAY_BASE_URL: z.url(),
    NEON_AI_GATEWAY_TOKEN: z.string().min(1),
  }),
};

/**
 * Validates one service's variables. Errors name the variables, never their values.
 * @param {keyof typeof groups} service
 */
export function getEnv(service, source = process.env) {
  const result = groups[service].safeParse(source);
  if (result.success) return result.data;
  const names = [...new Set(result.error.issues.map((i) => i.path.join(".")))];
  throw new Error(
    `Missing or invalid environment variables: ${names.join(", ")}. See docs/ENVIRONMENT.md.`,
  );
}
