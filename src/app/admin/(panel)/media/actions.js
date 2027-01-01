"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { audit } from "@/lib/audit";
import { UserError } from "@/lib/errors";
import { CONSENT_CHOICES, CONSENT_LABELS, toChoice } from "@/lib/media/rules";
import { addPhotoLink, openShortVideo } from "@/lib/media/links";
import { openShortMap, searchPlaces } from "@/lib/media/places";
import { findUses } from "@/lib/media/store";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const id = z.string().min(1).max(60);

const detailsSchema = z.object({
  id,
  alt: z.string().trim().max(250, "Keep the description under 250 characters."),
  caption: z.string().trim().max(500, "Keep the caption under 500 characters."),
  folderId: z.string().max(60).transform((v) => v || null),
  focalX: z.coerce.number().min(0).max(1),
  focalY: z.coerce.number().min(0).max(1),
  consent: z.enum(Object.keys(CONSENT_LABELS)).optional(),
});

const edge = z.number().int().min(1).max(30_000).nullable().catch(null);
const address = z.string().trim().min(1, "Paste an address first.").max(2000, "This address is too long.");

/** Adds a photo from its address on the internet. */
export async function linkPhoto(input) {
  return runStaffAction("media.upload", z.object({ address, width: edge, height: edge }), input, async (data, staff) => ({ file: toChoice(await addPhotoLink(data, staff.id)) }));
}

/** Finds the real address behind a short one from the TikTok or Facebook app. */
export async function findShortVideo(input) {
  return runStaffAction("media.upload", z.object({ address }), input, async (data) => ({ address: await openShortVideo(data.address) }));
}

/** For the map: looks for a place by name. */
export async function findPlaces(input) {
  return runStaffAction("content.draft", z.object({ words: z.string().trim().min(2, "Write the name of a place.").max(200) }), input, async ({ words }) => ({ places: await searchPlaces(words) }));
}

/** For the map: reads the place from an address of Google Maps. */
export async function openMapAddress(input) {
  return runStaffAction("content.draft", z.object({ address }), input, async (data) => ({ place: await openShortMap(data.address) }));
}

/** Changes one file, and records who decided about consent. */
async function changeMedia(tx, mediaId, { consent, ...input }, staff) {
  const media = await tx.media.findFirst({ where: { id: mediaId, deletedAt: null } });
  if (!media) throw new UserError("That file is no longer in the library.");
  const changesConsent = consent && consent !== media.consent;
  if (changesConsent && !can(staff.role, "media.manage")) throw new UserError("Only an Editor or above can change consent.");
  const saved = await tx.media.update({
    where: { id: mediaId },
    data: { ...input, ...(changesConsent && { consent, hasPeople: consent !== "NOT_NEEDED" }) },
  });
  await audit({
    staffId: staff.id, action: changesConsent ? "consent" : "update", entityType: "media", entityId: mediaId,
    summary: changesConsent ? `Set consent for ${media.filename} to “${CONSENT_LABELS[consent]}”` : `Edited ${media.filename}`,
    detail: changesConsent ? { before: media.consent, after: consent } : undefined,
  }, tx);
  return saved;
}

const describeSchema = z.object({
  items: z.array(z.object({ id, alt: z.string().trim().min(3, "Describe each picture in a few words.").max(250, "Keep the description under 250 characters.") })).min(1).max(40),
  consent: z.enum(Object.keys(CONSENT_CHOICES)),
});

/** Finishes pictures while they are being placed on a page. “Not confirmed yet” leaves an earlier decision as it was. */
export async function describeMedia(input) {
  return runStaffAction("media.upload", describeSchema, input, async ({ items, consent }, staff) => {
    const files = await prisma.$transaction(async (tx) => {
      const saved = [];
      for (const item of items) {
        const before = await tx.media.findFirst({ where: { id: item.id, deletedAt: null }, select: { consent: true } });
        if (before?.consent === "REFUSED") throw new UserError("Consent was refused for one of these pictures. Open it in the media library first.");
        saved.push(await changeMedia(tx, item.id, { alt: item.alt, ...(consent !== "UNCONFIRMED" && { consent }) }, staff));
      }
      return saved;
    }, { timeout: 30_000 });
    updateTag("media");
    revalidatePath("/admin/media");
    return { message: "Saved.", files: files.map(toChoice) };
  });
}

export async function saveMedia(_previous, formData) {
  return runStaffAction("media.upload", detailsSchema, formData, async ({ id: mediaId, ...input }, staff) => {
    await prisma.$transaction((tx) => changeMedia(tx, mediaId, input, staff));
    updateTag("media");
    revalidatePath("/admin/media");
    return "Saved.";
  });
}

export async function trashMedia(_previous, formData) {
  return runStaffAction("media.manage", z.object({ id }), formData, async (input, staff) => {
    const media = await prisma.media.findFirst({ where: { id: input.id, deletedAt: null } });
    if (!media) throw new UserError("That file is already in the trash.");
    const uses = await findUses(media.id);
    if (uses.length) throw new UserError(`It is still used in ${uses.length} place${uses.length === 1 ? "" : "s"}. Remove it there first.`);
    await prisma.$transaction(async (tx) => {
      await tx.media.update({ where: { id: media.id }, data: { deletedAt: new Date() } });
      await audit({ staffId: staff.id, action: "trash", entityType: "media", entityId: media.id, summary: `Moved ${media.filename} to the trash` }, tx);
    });
    updateTag("media");
    revalidatePath("/admin/media");
    return "Moved to the trash.";
  });
}

export async function restoreMedia(_previous, formData) {
  return runStaffAction("media.manage", z.object({ id }), formData, async (input, staff) => {
    const media = await prisma.media.findUnique({ where: { id: input.id } });
    if (!media?.deletedAt) throw new UserError("That file is not in the trash.");
    await prisma.$transaction(async (tx) => {
      await tx.media.update({ where: { id: media.id }, data: { deletedAt: null } });
      await audit({ staffId: staff.id, action: "restore", entityType: "media", entityId: media.id, summary: `Restored ${media.filename}` }, tx);
    });
    updateTag("media");
    revalidatePath("/admin/media");
    return "Restored.";
  });
}

const folderSchema = z.object({ name: z.string().trim().min(2, "Give the folder a name.").max(60) });

export async function createFolder(_previous, formData) {
  return runStaffAction("media.upload", folderSchema, formData, async ({ name }, staff) => {
    if (await prisma.folder.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) {
      throw new UserError("There is already a folder with that name.");
    }
    await prisma.$transaction(async (tx) => {
      const folder = await tx.folder.create({ data: { name } });
      await audit({ staffId: staff.id, action: "create", entityType: "folder", entityId: folder.id, summary: `Created the folder ${name}` }, tx);
    });
    revalidatePath("/admin/media");
    return "Folder created.";
  });
}
