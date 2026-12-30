import { AccessError, requireStaff } from "@/lib/auth/staff";
import { whyPrivate } from "@/lib/media/rules";
import { prisma } from "@/lib/prisma";

/** Files for the picker in the page editor. Staff only. */
export async function GET(request) {
  try {
    await requireStaff("content.draft");
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ message: error.message }, { status: error.status });
    throw error;
  }
  const query = new URL(request.url).searchParams;
  const contains = { contains: (query.get("q") ?? "").trim().slice(0, 100), mode: "insensitive" };
  const files = await prisma.media.findMany({
    where: {
      deletedAt: null, mimeType: query.get("kind") === "file" ? "application/pdf" : { startsWith: "image/" },
      OR: [{ filename: contains }, { alt: contains }, { caption: contains }],
    },
    orderBy: { createdAt: "desc" }, take: 60,
  });
  return Response.json(files.map((m) => ({
    id: m.id, alt: m.alt, filename: m.filename, width: m.width, height: m.height, v: m.updatedAt.getTime(), problem: whyPrivate(m),
  })), { headers: { "Cache-Control": "no-store" } });
}
