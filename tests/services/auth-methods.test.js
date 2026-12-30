import { expect, it } from "vitest";
import { getAuth } from "@/lib/auth/server";

it("the auth server offers the staff methods the admin area calls", () => {
  const { admin } = getAuth();
  for (const name of ["createUser", "setRole", "revokeUserSessions"]) expect(typeof admin[name], name).toBe("function");
});
