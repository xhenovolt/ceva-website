import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getTheme } from "@/lib/design";
import { findLive } from "@/lib/live";
import { makeVariant } from "@/lib/media/process";
import { isLinked, isPublic } from "@/lib/media/rules";
import { readFile as readStored } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { cardLine, cardName, NAME } from "@/lib/sharing";

const SIZE = { width: 1200, height: 630 };

const inline = (png) => `data:image/png;base64,${png.toString("base64")}`;

/** A person's portrait, only if visitors may see it. */
async function portrait(page) {
  const id = page.type === "team" && page.data.picture?.id;
  const media = id && (await prisma.media.findUnique({ where: { id } }));
  if (!media || isLinked(media) || !isPublic(media)) return null;
  return inline(await makeVariant(await readStored(media.storageKey), media, { width: 640, ratio: 1, format: "png" }));
}

const emblem = async () => {
  const png = await sharp(await readFile(join(process.cwd(), "public/emblem.webp"))).resize(160).png().toBuffer();
  return inline(png);
};

/** A picture with a page's name, for links shared without a photo. It only ever shows words that are live. */
export async function GET(_request, { params }) {
  const path = `/${((await params).path ?? []).join("/")}`;
  const page = await findLive(path);
  if (!page?.data) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const [{ deep }, logo, photo] = await Promise.all([getTheme(), emblem(), portrait(page)]);
  const title = cardName(path, page.title);
  const size = title.length > 70 ? 54 : title.length > (photo ? 18 : 36) ? 68 : 88;
  const card = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, color: deep.on, backgroundImage: `linear-gradient(120deg, ${deep.from}, ${deep.to})` }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into the picture, not shown on a page */}
        <img src={logo} alt="" width={112} height={112} style={{ width: 112, height: 112, flexShrink: 0, borderRadius: 56, background: "#ffffff", marginRight: 28 }} />
        {path === "/" ? "CEVA" : NAME}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
      {photo && <img src={photo} alt="" width={340} height={340} style={{ position: "absolute", right: 72, bottom: 72, width: 340, height: 340, borderRadius: 170, border: "8px solid #ffffff" }} />}
      <div style={{ display: "flex", flexDirection: "column", maxWidth: photo ? 670 : 1056 }}>
        <div style={{ fontSize: size, lineHeight: 1.12, letterSpacing: "-0.01em", WebkitTextStroke: `2px ${deep.on}` }}>{title}</div>
        <div style={{ fontSize: 34, marginTop: 24 }}>{cardLine(page)}</div>
      </div>
    </div>, SIZE);
  // WhatsApp skips large pictures, and a JPG is much smaller.
  const body = await sharp(Buffer.from(await card.arrayBuffer())).jpeg({ quality: 88 }).toBuffer();
  return new Response(body, { headers: { "Content-Type": "image/jpeg", "Content-Length": String(body.length), "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
}
