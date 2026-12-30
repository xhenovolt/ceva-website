import { getAuth } from "@/lib/auth/server";

/**
 * Sign-up is closed: staff are added by a Super Admin. Neon's admin calls go through
 * our own server actions instead, so every one is checked and logged.
 */
const CLOSED = new Set(["sign-up", "admin"]);

function handle(method) {
  return async (request, context) => {
    const { path } = await context.params;
    if (CLOSED.has(path?.[0]?.toLowerCase())) {
      return Response.json({ error: "Not available." }, { status: 403 });
    }
    return getAuth().handler()[method](request, context);
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const PATCH = handle("PATCH");
export const DELETE = handle("DELETE");
