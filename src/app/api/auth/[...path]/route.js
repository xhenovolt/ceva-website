import { getAuth } from "@/lib/auth/server";

/**
 * Sign-up is closed: staff are added by a Super Admin. Neon's admin calls go through
 * our own server actions instead, so every one is checked and logged. Calls that test
 * a password are closed too, so tries are counted (see src/lib/auth/password.js).
 */
const CLOSED = new Set(["sign-up", "admin", "verify-password", "change-password"]);

/** Anything else, such as an encoded slash, could turn into a closed address on the way. */
const PLAIN = /^[\w-][\w.-]*$/;

function handle(method) {
  return async (request, context) => {
    const { path } = await context.params;
    if (!path?.every((part) => PLAIN.test(part)) || CLOSED.has(path[0].toLowerCase())) {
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
