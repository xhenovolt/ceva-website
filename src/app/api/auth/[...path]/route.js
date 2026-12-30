import { getAuth } from "@/lib/auth/server";

/** Public sign-up is closed: staff accounts are created by invitation only. */
function isSignUp(path) {
  return path?.[0]?.toLowerCase() === "sign-up";
}

function handle(method) {
  return async (request, context) => {
    const { path } = await context.params;
    if (isSignUp(path)) return Response.json({ error: "Sign-up is closed." }, { status: 403 });
    return getAuth().handler()[method](request, context);
  };
}

export const GET = handle("GET");
export const POST = handle("POST");
export const PUT = handle("PUT");
export const PATCH = handle("PATCH");
export const DELETE = handle("DELETE");
