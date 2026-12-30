import "server-only";
import { randomUUID } from "node:crypto";
import { audit } from "../audit";
import { prisma } from "../prisma";
import { getStorage } from "../storage";
import { processUpload } from "./process";

/**
 * Cleans, stores and records one uploaded file. New pictures always start private.
 * @param {{ buffer: Buffer, filename: string, folderId?: string | null, staffId: string }} input
 */
export async function saveUpload({ buffer, filename, folderId = null, staffId }) {
  const file = await processUpload(buffer);
  const id = randomUUID();
  const storageKey = `media/${id}/original.${file.extension}`;
  await getStorage().upload(storageKey, file.body, { contentType: file.mimeType });
  const isImage = file.mimeType !== "application/pdf";
  try {
    return await prisma.$transaction(async (tx) => {
      const media = await tx.media.create({
        data: {
          id, storageKey, folderId,
          filename: filename.replace(/[\p{C}/\\]/gu, "").slice(-150) || "file",
          mimeType: file.mimeType, size: file.body.length, width: file.width, height: file.height,
          hasPeople: isImage, consent: isImage ? "UNCONFIRMED" : "NOT_NEEDED",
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
