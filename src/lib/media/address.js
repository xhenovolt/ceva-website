/** Reads the addresses that staff paste for photos and videos. Runs in the browser and on the server. */

const read = (value) => {
  try {
    const url = new URL(String(value).trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch { return null; }
};
const hostOf = (url) => url.hostname.toLowerCase().replace(/^(www|m|web)\./, "");
const isFacebook = (host) => host === "facebook.com" || host === "fb.com";

/**
 * What a video address leads to. `embed` is a player with as few marks as its maker allows,
 * `file` a video that our own player can show, and `cover` a still of it served by this website.
 * @returns {{ from: string, embed?: string, file?: string, cover: string | null } | null}
 */
export function videoSource(value) {
  const url = read(value);
  if (!url) return null;
  const host = hostOf(url);
  const path = url.pathname;
  const cover = (from, id) => `/media/cover/${from}/${id}`;

  const youtube = host === "youtu.be" ? path.slice(1).split("/")[0]
    : ["youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host) ? url.searchParams.get("v") ?? path.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] : null;
  if (youtube && /^[\w-]{11}$/.test(youtube)) {
    return { from: "YouTube", embed: `https://www.youtube-nocookie.com/embed/${youtube}?controls=0&rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1`, cover: cover("youtube", youtube) };
  }
  const vimeo = ["vimeo.com", "player.vimeo.com"].includes(host) && path.match(/^\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/);
  if (vimeo) {
    const secret = vimeo[2] ?? url.searchParams.get("h");
    return { from: "Vimeo", embed: `https://player.vimeo.com/video/${vimeo[1]}?${/^[0-9a-f]+$/.test(secret ?? "") ? `h=${secret}&` : ""}dnt=1&title=0&byline=0&portrait=0&badge=0&vimeo_logo=0`, cover: cover("vimeo", vimeo[1]) };
  }
  const tiktok = host === "tiktok.com" && path.match(/^\/(?:@[^/]+\/video|player\/v1|embed(?:\/v2)?)\/(\d{8,25})/)?.[1];
  if (tiktok) return { from: "TikTok", embed: `https://www.tiktok.com/player/v1/${tiktok}?music_info=0&description=0&rel=0&native_context_menu=0`, cover: cover("tiktok", tiktok) };

  if (isFacebook(host)) {
    const id = path.match(/^\/(?:reel|watch\/live)\/(\d+)/)?.[1] ?? path.match(/^\/[^/]+\/videos\/(?:[^/]+\/)?(\d+)/)?.[1]
      ?? (/^\/(watch\/?|video\.php|watch\/live\/?)$/.test(path) && url.searchParams.get("v")?.match(/^\d+$/)?.[0]);
    if (!id) return null;
    const clean = path.startsWith("/reel") ? `https://www.facebook.com/reel/${id}` : path.includes("/videos/") ? `https://www.facebook.com${path}` : `https://www.facebook.com/watch/?v=${id}`;
    return { from: "Facebook", embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(clean)}&show_text=false`, cover: null };
  }
  if (host === "dropbox.com" && /\.(mp4|webm|mov)$/i.test(path)) url.searchParams.set("raw", "1");
  if (url.protocol === "https:" && /\.(mp4|webm|mov|m4v)$/i.test(path)) return { from: host, file: url.href, cover: null };
  return null;
}

/** Short addresses that apps give when someone presses Share. The server has to ask where they lead. */
export function isShortVideo(value) {
  const url = read(value);
  if (!url) return false;
  const host = hostOf(url);
  return ["vm.tiktok.com", "vt.tiktok.com", "fb.watch"].includes(host) || (host === "tiktok.com" && url.pathname.startsWith("/t/")) || (isFacebook(host) && /^\/share\/(v|r)\//.test(url.pathname));
}

/** Facebook and Instagram stop these addresses after some days, so the photo itself has to be kept. */
export const mustCopy = (url) => /(^|\.)(fbcdn\.net|cdninstagram\.com)$/.test(new URL(url).hostname);

/**
 * Turns what someone pasted into the address of the photo itself.
 * @returns {{ url: string } | { problem: string }}
 */
export function photoAddress(value) {
  const url = read(value);
  if (!url) return { problem: "Paste the full address, starting with https://" };
  if (url.protocol !== "https:") return { problem: "This address starts with http://, which phones and browsers may block. Look for one that starts with https://" };
  if (url.href.length > 2000) return { problem: "This address is too long." };
  const host = hostOf(url);
  if (isFacebook(host) || host === "instagram.com" || host === "fb.watch") {
    return { problem: "This is the address of a post, not of the photo in it. On a computer, open the photo, right-click it, choose “Copy image address”, and paste that here. On a phone, save the photo and upload it." };
  }
  const drive = host === "drive.google.com" && (url.pathname.match(/\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id"));
  if (drive) return { url: `https://drive.google.com/thumbnail?id=${encodeURIComponent(drive)}&sz=w1600` };
  if (host === "dropbox.com") { url.searchParams.delete("dl"); url.searchParams.set("raw", "1"); }
  return { url: url.href };
}
