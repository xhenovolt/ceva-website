import "server-only";
import { randomUUID } from "node:crypto";
import { audit } from "../audit";
import { prisma } from "../prisma";
import { getStorage } from "../storage";
import { UserError } from "../errors";
import { MAX_VIDEO_BYTES } from "./rules";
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

/** A place in the bucket where a browser can put one video, for ten minutes. */
export async function startVideo() {
  const id = randomUUID();
  return { id, target: await getStorage().signedUploadUrl(incoming(id), { expiresIn: 600, maxSize: MAX_VIDEO_BYTES }) };
}

/** Checks and cleans a video that has arrived, and adds it to the library. Like pictures, it starts private. */
export async function finishVideo({ id, filename, folderId = null, width, height }, staffId) {
  if (folderId && !(await prisma.folder.findUnique({ where: { id: folderId } }))) throw new UserError("That folder no longer exists.");
  let buffer;
  try { buffer = await readFile(incoming(id)); } catch { throw new UserError("The video did not arrive. Please try again."); }
  try {
    return await keep({ file: { ...processVideo(buffer), width, height }, id, filename, folderId, staffId });
  } finally {
    await getStorage().delete(incoming(id)).catch(() => {});
  }
}

/** Stores a clean file and records it. */
async function keep({ file, id, filename, folderId, staffId }) {
  const storageKey = `media/${id}/original.${file.extension}`;
  await getStorage().upload(storageKey, file.body, { contentType: file.mimeType });
  const showsPeople = file.mimeType !== "application/pdf";
  try {
    return await prisma.$transaction(async (tx) => {
      const media = await tx.media.create({
        data: {
          id, storageKey, folderId,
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
    throw error;
  }
}

/** A link that opens one stored file for a while. Browsers can then fetch just the parts of a video they need. */
export const openLink = (key, seconds) => getStorage().url(key, { expiresIn: seconds });

/** Reads a stored file as a Buffer. */
export async function readFile(key) {
  const file = await getStorage().download(key);
  return Buffer.from(await file.arrayBuffer());
}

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
