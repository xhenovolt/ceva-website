import "server-only";
import { can } from "../permissions";
import { prisma } from "../prisma";
import { getAuth } from "./server";

export class AccessError extends Error {
  /** @param {"signed-out" | "not-staff" | "role"} reason */
  constructor(status, message, reason) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

/** The staff record for a login, or null if there is none or access is turned off. */
async function findStaff(authUserId) {
  const staff = await prisma.staff.findUnique({ where: { authUserId } });
  return staff && !staff.disabled ? staff : null;
}

/** Call at the top of every admin page, server action and route handler. */
export async function requireStaff(action = "admin.view") {
  const { data } = await getAuth().getSession();
  if (!data?.user) throw new AccessError(401, "Please sign in.", "signed-out");
  const staff = await findStaff(data.user.id);
  if (!staff) throw new AccessError(401, "This account is not on the staff list.", "not-staff");
  if (!can(staff.role, action)) throw new AccessError(403, "Your role does not allow this.", "role");
  return staff;
}
