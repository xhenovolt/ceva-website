import sharp from "sharp";
import { createRecent } from "@/lib/media/recent";

const recent = createRecent(12 * 1024 * 1024);

/** Tries twice. A site that does not answer is an error, which is not the same as a still that does not exist. */
async function ask(url, tries = 2) {
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (answer.status >= 500 || answer.status === 429) throw new Error("busy");
    // Read here, so that a picture that stops halfway is asked for again.
    return answer.ok ? Buffer.from(await answer.arrayBuffer()) : null;
  } catch (error) {
    if (tries > 1) return ask(url, tries - 1);
    throw error;
  }
}
const fromOembed = (address) => async (id) => {
  const text = await ask(address(id));
  let about = null;
  try { about = JSON.parse(text); } catch { /* not an answer we know */ }
  const still = URL.canParse(about?.thumbnail_url) && new URL(about.thumbnail_url);
  return still && still.protocol === "https:" && /\.(vimeocdn\.com|tiktokcdn(-\w+)?\.com|ibyteimg\.com)$/.test(still.hostname) ? ask(still) : null;
};

/** Where each cover comes from. YouTube has a small still as well, for when the large one is missing or too slow. The id is checked first, so nothing else can be asked for. */
const COVERS = {
  youtube: [/^[\w-]{11}$/, async (id) => (await ask(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, 1).catch(() => null)) ?? ask(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`)],
  vimeo: [/^\d{1,15}$/, fromOembed((id) => `https://vimeo.com/api/oembed.json?width=1280&url=https://vimeo.com/${id}`)],
  tiktok: [/^\d{8,25}$/, fromOembed((id) => `https://www.tiktok.com/oembed?url=https://www.tiktok.com/@_/video/${id}`)],
};

const NONE = "no such still";

/** A still of a video elsewhere. Visitors get it from us, so YouTube and TikTok do not hear of them before they press play. */
export async function GET(request, { params }) {
  const { from, id } = await params;
  const [shape, find] = Object.hasOwn(COVERS, from) ? COVERS[from] : [];
  const missing = (seconds) => new Response("Not found", { status: 404, headers: { "Cache-Control": `public, max-age=${seconds}` } });
  if (!shape?.test(id)) return missing(86400);
  const width = new URL(request.url).searchParams.get("w") === "640" ? 640 : 1280;
  try {
    const body = await recent([from, id, width].join("|"), async () => {
      const found = await find(id);
      if (!found) throw new Error(NONE);
      // Older YouTube stills have black bars, which trimming takes off.
      const picture = sharp(found, { limitInputPixels: 20_000_000 });
      return (from === "youtube" ? picture.trim({ background: "#000000", threshold: 18 }) : picture).resize({ width, height: 1280, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
    });
    return new Response(body, { headers: { "Content-Type": "image/webp", "Content-Length": String(body.length), "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
  } catch (error) {
    if (error.message === NONE) return missing(600);
    // Not remembered, so the next visitor gets the still as soon as the other site answers again.
    return new Response("Not available now", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
