import "server-only";
import { headers } from "next/headers";
import { UserError } from "../errors";
import { prisma } from "../prisma";
import { getAuth } from "./server";

const WINDOW = 15 * 60 * 1000;
const MOST = 5;

/** Counts a try before checking it, so many at once cannot slip through. */
async function countTry(key) {
  const now = Date.now();
  const old = now - WINDOW;
  const [row] = await prisma.$queryRaw`
    insert into "RateLimit" (id, key, count, "lastRequest") values (${key}, ${key}, 1, ${now})
    on conflict (key) do update set
      count = case when "RateLimit"."lastRequest" < ${old} then 1 else "RateLimit".count + 1 end,
      "lastRequest" = case when "RateLimit"."lastRequest" < ${old} then ${now} else "RateLimit"."lastRequest" end
    returning count`;
  return row.count;
}

/** Makes sure the person at the keyboard knows the password of the signed-in account. Throws if not. */
export async function confirmPassword(password, staffId) {
  const key = `password:${staffId}`;
  if (await countTry(key) > MOST) throw new UserError("Too many wrong passwords. Wait 15 minutes, then try again.");
  const from = await headers();
  const sent = new Headers({ "content-type": "application/json" });
  for (const name of ["cookie", "origin", "referer", "user-agent"]) if (from.get(name)) sent.set(name, from.get(name));
  const url = `https://${from.get("host") ?? "localhost"}/api/auth/verify-password`;
  const response = await getAuth().handler().POST(
    new Request(url, { method: "POST", headers: sent, body: JSON.stringify({ password }) }),
    { params: Promise.resolve({ path: ["verify-password"] }) },
  );
  const answer = await response.json().catch(() => null);
  if (response.status === 200 && answer?.status === true) {
    await prisma.rateLimit.deleteMany({ where: { key } });
    return;
  }
  if (response.status === 400) throw new UserError("That password is not right. If you sign in with Google, set a password first at /admin/set-password.");
  if (response.status === 401) throw new UserError("Please sign in again, then retry.");
  throw new UserError("Your password could not be checked just now. Nothing was changed. Please try again.");
}
