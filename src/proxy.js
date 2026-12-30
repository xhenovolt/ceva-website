import { getAuth } from "@/lib/auth/server";

let guard;

/**
 * Finishes Google sign-in and sends signed-out visitors to the login page.
 * This is a convenience, not the security check: every admin page and action
 * checks the session and role itself.
 */
export function proxy(request) {
  guard ??= getAuth().middleware({
    loginUrl: "/admin/login",
    publicRoutes: ["/admin/login", "/admin/set-password"],
  });
  return guard(request);
}

export const config = { matcher: ["/admin/:path*"] };
