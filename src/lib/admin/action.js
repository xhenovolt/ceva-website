import "server-only";
import { UserError } from "../errors";
import { AccessError, requireStaff } from "../auth/staff";

const done = (result) => ({ ok: true, message: "Saved.", ...(typeof result === "string" ? { message: result } : result) });

/**
 * Wraps a server action: checks the session and role, validates input, then runs it.
 * @param {string} permission
 * @param {import("zod").ZodType} schema
 * @param {FormData | object} input
 * @param {(input: any, staff: any) => Promise<string | object | void>} run returns a success message, or { message, ...extra }
 */
export async function runStaffAction(permission, schema, input, run) {
  try {
    const staff = await requireStaff(permission);
    const parsed = schema.safeParse(input instanceof FormData ? Object.fromEntries(input) : input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return { ok: false, message: issue.message, field: issue.path.join(".") };
    }
    return done(await run(parsed.data, staff));
  } catch (error) {
    if (error instanceof AccessError || error instanceof UserError) {
      return { ok: false, message: error.message };
    }
    console.error("Staff action failed:", error?.name, error?.code ?? "");
    return { ok: false, message: "Something went wrong. Nothing was saved. Please try again." };
  }
}
