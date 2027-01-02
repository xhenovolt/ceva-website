import "server-only";
import { randomUUID } from "node:crypto";
import { audit } from "../audit";
import { prisma } from "../prisma";
import { getStorage } from "../storage";
import { UserError } from "../errors";
import { tryReading } from "../retry";
import { coverKey, MAX_UPLOAD_BYTES, MAX_VIDEO_BYTES } from "./rules";
import { processUpload } from "./process";
import { processVideo } from "./video";

/**
 * Cleans, stores and records one uploaded file. New pictures always start private.
 * @param {{ buffer: Buffer, filename: string, folderId?: string | null, staffId: string }} input
 */
export async function saveUpload({ buffer, filename, folderId = null, staffId }) {
  return keep({ file: await processUpload(buffer), id: randomUUID(), filename, folderId, staffId });
}

const incoming = (id) => `incoming/${id}`;

/** A place in the bucket where a browser can put one file, for ten minutes. `kind` is "video", or "file" for a picture or PDF. */
export async function startFile(kind) {
  const id = randomUUID();
  return { id, target: await getStorage().signedUploadUrl(incoming(id), { expiresIn: 600, maxSize: kind === "video" ? MAX_VIDEO_BYTES : MAX_UPLOAD_BYTES }) };
}

/** Checks and cleans a file that has arrived, and adds it to the library. Pictures and videos start private. */
export async function finishFile({ kind, id, filename, folderId = null, width, height, cover }, staffId) {
  if (folderId && !(await prisma.folder.findUnique({ where: { id: folderId } }))) throw new UserError("That folder no longer exists.");
  let buffer;
  try { buffer = await readFile(incoming(id)); } catch { throw new UserError("The file did not arrive. Please try again."); }
  try {
    if (kind !== "video" && buffer.length > MAX_UPLOAD_BYTES) throw new UserError("This file is too big. The limit is 20 MB.");
    const file = kind === "video" ? { ...processVideo(buffer), width, height } : await processUpload(buffer);
    return await keep({ file, id, filename, folderId, staffId, still: kind === "video" ? await cleanStill(cover) : null });
  } finally {
    await getStorage().delete(incoming(id)).catch(() => {});
  }
}

/** The still the browser made, as a clean picture. Null when there is none or it cannot be read: a video never fails because of it. */
async function cleanStill(cover) {
  if (!cover) return null;
  try {
    const { body, mimeType } = await processUpload(Buffer.from(cover.slice(cover.indexOf(",") + 1), "base64"));
    return mimeType === "image/webp" ? body : null;
  } catch { return null; }
}

/** Stores a clean file and records it. */
async function keep({ file, id, filename, folderId, staffId, still = null }) {
  const storageKey = `media/${id}/original.${file.extension}`;
  await getStorage().upload(storageKey, file.body, { contentType: file.mimeType });
  const hasCover = Boolean(still) && await getStorage().upload(coverKey(storageKey), still, { contentType: "image/webp" }).then(() => true, () => false);
  const showsPeople = file.mimeType !== "application/pdf";
  try {
    return await prisma.$transaction(async (tx) => {
      const media = await tx.media.create({
        data: {
          id, storageKey, folderId, hasCover,
          filename: filename.replace(/[\p{C}/\\]/gu, "").slice(-150) || "file",
          mimeType: file.mimeType, size: file.body.length, width: file.width, height: file.height,
          hasPeople: showsPeople, consent: showsPeople ? "UNCONFIRMED" : "NOT_NEEDED",
        },
      });
      await audit({ staffId, action: "upload", entityType: "media", entityId: id, summary: `Uploaded ${media.filename}` }, tx);
      return media;
    });
  } catch (error) {
    await getStorage().delete(storageKey).catch(() => {});
    if (hasCover) await getStorage().delete(coverKey(storageKey)).catch(() => {});
    throw error;
  }
}

/** A link that opens one stored file for a while. Browsers can then fetch just the parts of a video they need. */
export const openLink = (key, seconds) => getStorage().url(key, { expiresIn: seconds });

/** Reads a stored file as a Buffer, and tries again when the connection drops halfway. */
export const readFile = (key) => tryReading(async () => Buffer.from(await (await getStorage().download(key)).arrayBuffer()));

/**
 * Everywhere a file is used, in drafts as well as on published pages.
 * @returns {Promise<{ kind: string, id: string, title: string }[]>}
 */
export async function findUses(id) {
  const like = `%${id}%`;
  return prisma.$queryRaw`
    select 'Page' as kind, id, title from "Page"
      where "deletedAt" is null and (draft::text like ${like} or published::text like ${like} or seo::text like ${like})
    union all
    select 'Shared section', id, name from "Section"
      where "deletedAt" is null and (draft::text like ${like} or published::text like ${like})
    union all
    select type, id, title from "Entry"
      where "deletedAt" is null and ("coverId" = ${id} or data::text like ${like} or published::text like ${like} or seo::text like ${like})
    union all
    select 'Setting', key, key from "Setting" where value::text like ${like}
    limit 100`;
}
