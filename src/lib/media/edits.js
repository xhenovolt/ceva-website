import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { audit } from "../audit";
import { UserError } from "../errors";
import { can } from "../permissions";
import { prisma } from "../prisma";
import { getStorage } from "../storage";
import { processUpload } from "./process";
import { isLinked } from "./rules";
import { readFile } from "./store";

/**
 * An edited photo is kept beside its original, as media/<id>/edit-<time>-from-<original>.webp. The name of the
 * original is in it, so every photo can go back to how it was uploaded. Visitors only ever get the current one.
 */
const EDIT = /^(media\/[^/]+\/)edit-\d+-from-(original\.\w+)$/;
export const originalKey = (key) => key.replace(EDIT, "$1$2");
export const isEdited = (media) => EDIT.test(media.storageKey);

async function photoOrFail(id, db = prisma) {
  const media = await db.media.findFirst({ where: { id, deletedAt: null } });
  if (!media) throw new UserError("That photo is no longer in the library.");
  if (isLinked(media)) throw new UserError("This photo is kept on another website, so it cannot be edited here. Save it to your device, upload it, and edit that one.");
  if (!media.mimeType.startsWith("image/")) throw new UserError("Only photos can be edited.");
  if (media.consent === "REFUSED") throw new UserError("Consent was refused for this photo, so it cannot be used or edited.");
  return media;
}

/** The full photo for the editor: as it is now, or as it was uploaded. For staff only. */
export async function openPhoto({ id, original }) {
  const media = await photoOrFail(id);
  return { body: await readFile(original ? originalKey(media.storageKey) : media.storageKey), mimeType: media.mimeType, edited: isEdited(media) };
}

const tidy = async (key) => { if (EDIT.test(key)) await getStorage().delete(key).catch(() => {}); };

/**
 * Saves an edited photo, either in place of the old look everywhere it is used, or as a new photo in the library.
 * Changing what visitors already see is for those who may publish.
 */
export async function saveEdit({ id, buffer, as }, staff) {
  const before = await photoOrFail(id);
  const mayManage = can(staff.role, "media.manage");
  if (as === "same" && !mayManage) throw new UserError("Only an Editor or above can change a photo everywhere. Save it as a new photo instead.");
  const file = await processUpload(buffer);
  if (file.mimeType !== "image/webp") throw new UserError("The edited photo could not be read. Please try again.");
  const size = { width: file.width, height: file.height, size: file.body.length, mimeType: file.mimeType };
  // After cropping, the old important spot may be somewhere else.
  const spot = file.width === before.width && file.height === before.height ? {} : { focalX: 0.5, focalY: 0.5 };

  if (as === "new") {
    const copy = randomUUID(), storageKey = `media/${copy}/original.webp`;
    await getStorage().upload(storageKey, file.body, { contentType: file.mimeType });
    try {
      return await prisma.$transaction(async (tx) => {
        const media = await tx.media.create({ data: {
          id: copy, storageKey, ...size, alt: before.alt, caption: before.caption, folderId: before.folderId, hasPeople: before.hasPeople,
          filename: `${before.filename.replace(/( \(edited\))?(\.\w{2,5})?$/, "").slice(0, 130)} (edited).webp`,
          // Whoever may not decide about consent cannot pass it on to a new picture either.
          consent: mayManage ? before.consent : "UNCONFIRMED",
        } });
        await audit({ staffId: staff.id, action: "upload", entityType: "media", entityId: copy, summary: `Saved an edited copy of ${before.filename}`, detail: { from: id } }, tx);
        return media;
      });
    } catch (error) {
      await getStorage().delete(storageKey).catch(() => {});
      throw error;
    }
  }

  const original = originalKey(before.storageKey);
  if (!/^media\/[^/]+\/original\.\w+$/.test(original)) throw new UserError("This photo can only be saved as a new photo.");
  const storageKey = original.replace(/(original\.\w+)$/, `edit-${Date.now()}-from-$1`);
  await getStorage().upload(storageKey, file.body, { contentType: file.mimeType });
  let media;
  try { media = await change(before, { ...size, ...spot, storageKey }, staff, `Edited the photo ${before.filename}`); } catch (error) { await tidy(storageKey); throw error; }
  await tidy(before.storageKey);
  return media;
}

/** Brings back the photo as it was uploaded. */
export async function undoEdits({ id }, staff) {
  if (!can(staff.role, "media.manage")) throw new UserError("Only an Editor or above can do this.");
  const before = await photoOrFail(id);
  if (!isEdited(before)) throw new UserError("This is already the original photo.");
  const storageKey = originalKey(before.storageKey);
  const body = await readFile(storageKey);
  const { width, height, format } = await sharp(body).metadata();
  const media = await change(before, { storageKey, width, height, size: body.length, mimeType: `image/${format}`, focalX: 0.5, focalY: 0.5 }, staff, `Went back to the original of ${before.filename}`);
  await tidy(before.storageKey);
  return media;
}

/** Only if nobody else saved this photo in the meantime. */
function change(before, data, staff, summary) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.media.updateMany({ where: { id: before.id, storageKey: before.storageKey, deletedAt: null }, data });
    if (!count) throw new UserError("Someone else just changed this photo. Close the editor, and open it again.");
    await audit({ staffId: staff.id, action: "update", entityType: "media", entityId: before.id, summary }, tx);
    return tx.media.findUnique({ where: { id: before.id } });
  });
}
