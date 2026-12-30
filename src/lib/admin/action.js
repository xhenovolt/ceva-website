import "server-only";
import { AccessError, requireStaff } from "../auth/staff";

/** An error whose message is safe and useful to show to staff. */
export class UserError extends Error {}

/**
 * Wraps a server action: checks the session and role, validates input, then runs it.
 * @param {string} permission
 * @param {import("zod").ZodType} schema
 * @param {(input: any, staff: any) => Promise<string | void>} run returns a success message
 */
export async function runStaffAction(permission, schema, formData, run) {
  try {
    const staff = await requireStaff(permission);
    const parsed = schema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return { ok: false, message: issue.message, field: issue.path.join(".") };
    }
    return { ok: true, message: (await run(parsed.data, staff)) ?? "Saved." };
  } catch (error) {
    if (error instanceof AccessError || error instanceof UserError) {
      return { ok: false, message: error.message };
    }
    console.error("Staff action failed:", error?.name, error?.code ?? "");
    return { ok: false, message: "Something went wrong. Nothing was saved. Please try again." };
  }
}
