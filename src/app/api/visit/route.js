import { cookies } from "next/headers";
import { requireStaff } from "@/lib/auth/staff";
import { CHOICE_COOKIE, COOKIE_DAYS, VISITOR_COOKIE } from "@/lib/visits/choice";
import { newCookie, recordVisit } from "@/lib/visits/store";
import { cleanPath, deviceOf, isLocal, robotName, sourceOf } from "@/lib/visits/who";

const nothing = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/** Staff reading their own website would make the numbers too high. */
async function isStaff(jar) {
  if (!jar.getAll().some(({ name }) => /session/i.test(name))) return false;
  return requireStaff().then(() => true, () => false);
}

/** Counts one opened page. The browser of a visitor calls this, and `proxy.js` does it for robots. It never says whether it counted. */
export async function POST(request) {
  const agent = (request.headers.get("user-agent") ?? "").slice(0, 400);
  const host = request.headers.get("host");
  if (isLocal(host)) return nothing();
  const text = await request.text().catch(() => "");
  if (text.length > 3000) return nothing();
  let input = null;
  try { input = JSON.parse(text); } catch { /* not from our own page */ }
  const path = cleanPath(input?.path);
  if (!path) return nothing();

  try {
    const robot = robotName(agent) ?? (input.driven ? "Other robots" : null);
    if (robot) {
      await recordVisit({ path, robot });
      return nothing();
    }
    const origin = request.headers.get("origin");
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return nothing();
    const jar = await cookies();
    if (await isStaff(jar)) return nothing();

    const agreed = jar.get(CHOICE_COOKIE)?.value === "yes";
    const known = jar.get(VISITOR_COOKIE)?.value;
    let cookie = agreed && /^[0-9a-f-]{36}$/.test(known ?? "") ? known : null;
    const fresh = agreed && !cookie;
    if (fresh) cookie = newCookie();
    const country = request.headers.get("x-vercel-ip-country");
    await recordVisit({
      path, agent, cookie, fresh, address: request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "",
      source: sourceOf(input.from, new URL(origin).hostname, agent), device: deviceOf(agent), country: /^[A-Z]{2}$/.test(country ?? "") ? country : null,
    });
    if (fresh) jar.set(VISITOR_COOKIE, cookie, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: COOKIE_DAYS * 86_400 });
  } catch (error) {
    console.error("A visit was not counted:", error?.name, error?.code ?? "");
  }
  return nothing();
}

/** Forgets a visitor who changed their mind. */
export async function DELETE() {
  (await cookies()).delete(VISITOR_COOKIE);
  return nothing();
}
