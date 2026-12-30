import "server-only";
import { redirect } from "next/navigation";
import { AccessError, requireStaff } from "../auth/staff";

/** Guard for admin pages: sends people to the login page, or back to the dashboard. */
export async function requirePageStaff(permission = "admin.view") {
  try {
    return await requireStaff(permission);
  } catch (error) {
    if (!(error instanceof AccessError)) throw error;
    if (error.reason === "role") redirect("/admin?denied=1");
    redirect(error.reason === "not-staff" ? "/admin/login?error=not_staff" : "/admin/login");
  }
}
