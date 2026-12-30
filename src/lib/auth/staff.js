import "server-only";
import { can } from "../permissions";
import { prisma } from "../prisma";
import { getAuth } from "./server";

export class AccessError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** The signed-in staff member, or null. A login with no Staff row gets null. */
export async function getStaff() {
  const { data } = await getAuth().getSession();
  if (!data?.user) return null;
  const staff = await prisma.staff.findUnique({ where: { authUserId: data.user.id } });
  return staff && !staff.disabled ? staff : null;
}

/** Call at the top of every admin page, server action and route handler. */
export async function requireStaff(action = "admin.view") {
  const staff = await getStaff();
  if (!staff) throw new AccessError(401, "Please sign in.");
  if (!can(staff.role, action)) throw new AccessError(403, "Your role does not allow this.");
  return staff;
}
