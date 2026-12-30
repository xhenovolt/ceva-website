import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/** For uptime checks. Reports only whether the database answers. */
export async function GET() {
  await connection();
  try {
    await prisma.$queryRaw`select 1`;
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
