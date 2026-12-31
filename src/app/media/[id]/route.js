import { requireStaff } from "@/lib/auth/staff";
import { makeVariant } from "@/lib/media/process";
import { isPublic, RATIOS, WIDTHS } from "@/lib/media/rules";
import { readFile } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";

const OTHER = { png: "image/png", jpg: "image/jpeg" };
const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

async function isStaff() {
  try {
    await requireStaff();
    return true;
  } catch {
    return false;
  }
}

/** Serves a file from the private bucket. Visitors only ever get files that pass `isPublic`. */
export async function GET(request, { params }) {
  const { id } = await params;
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) return notFound();
  const open = isPublic(media);
  if (!open && !(await isStaff())) return notFound();

  const query = new URL(request.url).searchParams;
  const width = Number(query.get("w") ?? 1280);
  const ratioName = query.get("ratio");
  if (!WIDTHS.includes(width) || (ratioName && !Object.hasOwn(RATIOS, ratioName))) {
    return new Response("Unknown size", { status: 400 });
  }

  // Some apps cannot show WebP, so they ask for one of these.
  const format = Object.hasOwn(OTHER, query.get("format") ?? "") ? query.get("format") : null;
  let body = await readFile(media.storageKey);
  const isPdf = media.mimeType === "application/pdf";
  if (!isPdf) body = await makeVariant(body, media, { width, ratio: RATIOS[ratioName], format });
  return new Response(body, {
    headers: {
      "Content-Type": format && !isPdf ? OTHER[format] : media.mimeType,
      "Content-Length": String(body.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      // Short enough that withdrawing consent takes effect within the hour.
      "Cache-Control": open ? "public, max-age=3600" : "private, no-store",
      ...(isPdf && { "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(media.filename)}` }),
    },
  });
}
