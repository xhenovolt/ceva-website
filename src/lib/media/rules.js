/** Rules shared by the server and the admin screens. No secrets or server code here. */

export const WIDTHS = [320, 640, 960, 1280, 1920];
export const RATIOS = { "1x1": 1, "4x3": 4 / 3, "16x9": 16 / 9, "3x4": 3 / 4, share: 1200 / 630 };
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;
export const isVideo = (media) => Boolean(media?.mimeType?.startsWith("video/"));

/** A photo that stays on another website. Its storage key is the address. */
export const isLinked = (media) => media?.mimeType === "image/link";

export const CONSENT_LABELS = {
  UNCONFIRMED: "Not confirmed yet",
  CONFIRMED: "Consent given and on file",
  REFUSED: "Consent refused or withdrawn",
  NOT_NEEDED: "Nobody can be recognised",
};

/** What someone can choose while adding a picture. Refusing is done in the media library. */
export const CONSENT_CHOICES = { UNCONFIRMED: CONSENT_LABELS.UNCONFIRMED, CONFIRMED: CONSENT_LABELS.CONFIRMED, NOT_NEEDED: CONSENT_LABELS.NOT_NEEDED };

/**
 * The single rule for what visitors may see. A picture or video needs a description, and
 * consent that is either on file or not needed. Anything else stays private.
 */
export function isPublic(media) {
  if (!media || media.deletedAt) return false;
  if (media.mimeType === "application/pdf") return true;
  return Boolean(media.alt?.trim()) && (media.consent === "CONFIRMED" || media.consent === "NOT_NEEDED");
}

/** Says in plain words what still keeps a file private. */
export function whyPrivate(media) {
  if (isPublic(media)) return null;
  if (media.deletedAt) return "It is in the trash.";
  if (media.consent === "REFUSED") return "Consent was refused, so it cannot be used.";
  const todo = [];
  if (!media.alt?.trim()) todo.push("a description");
  if (media.consent === "UNCONFIRMED") todo.push("a consent decision");
  return `It needs ${todo.join(" and ")}.`;
}

/** What the picture chooser knows about a file. */
export const toChoice = (m) => ({
  id: m.id, alt: m.alt, filename: m.filename, width: m.width, height: m.height, focalX: m.focalX, focalY: m.focalY, v: m.updatedAt.getTime(), problem: whyPrivate(m), refused: m.consent === "REFUSED", film: isVideo(m), hasCover: m.hasCover, linked: isLinked(m),
});

/** The browser icon: a small square PNG, which every browser can show. */
export const iconUrl = ({ id, v }) => `${mediaUrl(id, { w: 320, ratio: "1x1", v })}&format=png`;

/** The still of a library video, or undefined when it has none. */
export const coverUrl = (film, w = 960) => (film?.hasCover ? mediaUrl(film.id, { w, v: film.v }) : undefined);

/** Where the still of a video is kept: beside the video itself. */
export const coverKey = (storageKey) => storageKey.replace(/[^/]+$/, "cover.webp");

/** Address of an image at a given size, optionally cropped around its focal point. */
export function mediaUrl(id, { w, ratio, v } = {}) {
  const query = new URLSearchParams();
  if (w) query.set("w", w);
  if (ratio) query.set("ratio", ratio);
  if (v) query.set("v", v);
  const text = query.toString();
  return `/media/${id}${text ? `?${text}` : ""}`;
}
