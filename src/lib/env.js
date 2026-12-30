import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
});

/**
 * Returns the validated environment. Errors name the variables, never their values.
 * @returns {z.infer<typeof schema>}
 */
export function getEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  const names = [...new Set(result.error.issues.map((i) => i.path.join(".")))];
  throw new Error(
    `Missing or invalid environment variables: ${names.join(", ")}. See docs/ENVIRONMENT.md.`,
  );
}
