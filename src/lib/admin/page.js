import "server-only";
import { redirect } from "next/navigation";
import { AccessError, requireStaff } from "../auth/staff";

/** Guard for admin pages: sends people to the login page, or back to the dashboard. */
export async function requirePageStaff(permission = "admin.view") {
  try {
    return await requireStaff(permission);
  } catch (error) {
    if (!(error instanceof AccessError)) throw error;
    redirect(error.status === 401 ? "/admin/login" : "/admin?denied=1");
  }
}
