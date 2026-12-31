import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";

let guard;

/**
 * For the admin area: finishes Google sign-in and sends signed-out visitors to the login page.
 * This is a convenience, not the security check: every admin page and action
 * checks the session and role itself.
 *
 * For the website: only robots come through here (see `matcher`), because they do not run
 * the script that counts people. Nobody else waits for it.
 */
export function proxy(request, event) {
  const { pathname, origin } = request.nextUrl;
  if (/^\/admin(\/|$)/.test(pathname)) {
    guard ??= getAuth().middleware({
      loginUrl: "/admin/login",
      publicRoutes: ["/admin/login", "/admin/set-password"],
    });
    return guard(request);
  }
  if (request.method === "GET") {
    const headers = { "Content-Type": "application/json", "User-Agent": request.headers.get("user-agent") ?? "" };
    event.waitUntil(fetch(`${origin}/api/visit`, { method: "POST", headers, body: JSON.stringify({ path: pathname }) }).catch(() => {}));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    {
      source: "/((?!admin|api|_next|media|share|.*\\.).*)",
      has: [{ type: "header", key: "user-agent", value: ".*([Bb]ot|[Cc]rawl|[Ss]pider|externalhit|meta-external|WhatsApp/|Slurp|[Pp]review|curl|[Pp]ython|Google-|GoogleOther|ChatGPT|anthropic).*" }],
    },
  ],
};
