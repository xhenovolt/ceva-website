import { requireStaff } from "@/lib/auth/staff";
import { makeVariant } from "@/lib/media/process";
import { createRecent } from "@/lib/media/recent";
import { coverKey, isLinked, isPublic, isVideo, RATIOS, WIDTHS } from "@/lib/media/rules";
import { openLink, readFile } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";

const recent = createRecent();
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
  // A video with a width is its still, which is served like any other picture.
  const still = isVideo(media) && query.has("w");
  if (still && !media.hasCover) return notFound();

  if (isVideo(media) && !still) {
    // The link outlives this answer in the browser, so a video never stops halfway. Withdrawn consent takes effect within two hours.
    return new Response(null, { status: 302, headers: { Location: await openLink(media.storageKey, 7200), "Cache-Control": open ? "public, max-age=600, s-maxage=600" : "private, no-store" } });
  }

  if (isLinked(media)) {
    return new Response(null, { status: 302, headers: { Location: media.storageKey, "Referrer-Policy": "no-referrer", "Cache-Control": open ? "public, max-age=1800, s-maxage=1800" : "private, no-store" } });
  }

  const width = Number(query.get("w") ?? 1280);
  const ratioName = query.get("ratio");
  if (!WIDTHS.includes(width) || (ratioName && (still || !Object.hasOwn(RATIOS, ratioName)))) {
    return new Response("Unknown size", { status: 400 });
  }

  // Some apps cannot show WebP, so they ask for one of these.
  const format = Object.hasOwn(OTHER, query.get("format") ?? "") ? query.get("format") : null;
  const isPdf = media.mimeType === "application/pdf";
  const key = still ? coverKey(media.storageKey) : media.storageKey;
  const make = async () => makeVariant(await readFile(key), media, { width, ratio: RATIOS[ratioName], format });
  // Whether this reader may see it was decided above, every time. An edited photo has another storage key.
  const body = isPdf ? await readFile(media.storageKey) : await recent([key, media.focalX, media.focalY, width, ratioName, format].join("|"), make);
  return new Response(body, {
    headers: {
      "Content-Type": format && !isPdf ? OTHER[format] : still ? "image/webp" : media.mimeType,
      "Content-Length": String(body.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      // The host keeps a copy near visitors, so a picture is not made again for each of them. Both
      // times together are short enough that withdrawing consent takes effect within the hour.
      "Cache-Control": open ? "public, max-age=1800, s-maxage=1800" : "private, no-store",
      ...(isPdf && { "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(media.filename)}` }),
    },
  });
}
