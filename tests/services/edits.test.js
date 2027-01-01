import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { isEdited, openPhoto, originalKey, saveEdit, undoEdits } from "@/lib/media/edits";
import { saveUpload } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";

const picture = (width, height, background, alpha) => sharp({ create: { width, height, channels: alpha ? 4 : 3, background } }).png().toBuffer();
const made = [], keys = new Set();
const note = (media) => { if (!made.includes(media.id)) made.push(media.id); keys.add(media.storageKey); return media; };

// Uses made-up pictures and removes everything it makes.
describe("editing a photo, end to end", () => {
  afterAll(async () => {
    for (const key of keys) await getStorage().delete(key).catch(() => {});
    await prisma.auditLog.deleteMany({ where: { entityType: "media", entityId: { in: made } } });
    await prisma.media.deleteMany({ where: { id: { in: made } } });
    await prisma.$disconnect();
  }, 120_000);

  it("keeps the original, never loosens consent, and goes back", async () => {
    const boss = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } }), author = { ...boss, role: "AUTHOR" };
    const first = note(await saveUpload({ buffer: await picture(300, 200, "#aa3300"), filename: "edit-check.png", staffId: boss.id }));
    await prisma.media.update({ where: { id: first.id }, data: { alt: "Check", consent: "CONFIRMED", focalX: 0.9 } });

    const clear = await picture(240, 240, { r: 0, g: 0, b: 200, alpha: 0.5 }, true);
    await expect(saveEdit({ id: first.id, buffer: clear, as: "same" }, author)).rejects.toThrow(/Editor/);
    const edited = note(await saveEdit({ id: first.id, buffer: clear, as: "same" }, boss));
    expect(edited).toMatchObject({ id: first.id, width: 240, height: 240, alt: "Check", consent: "CONFIRMED", focalX: 0.5 });
    expect([isEdited(edited), originalKey(edited.storageKey)]).toEqual([true, first.storageKey]);
    const now = await openPhoto({ id: first.id });
    expect([now.edited, (await sharp(now.body).metadata()).hasAlpha]).toEqual([true, true]);
    expect((await sharp((await openPhoto({ id: first.id, original: true })).body).metadata()).width).toBe(300);

    const copy = note(await saveEdit({ id: first.id, buffer: clear, as: "new" }, author));
    expect(copy).toMatchObject({ consent: "UNCONFIRMED", alt: "Check", filename: "edit-check (edited).webp" });
    expect(copy.id).not.toBe(first.id);

    const back = note(await undoEdits({ id: first.id }, boss));
    expect(back).toMatchObject({ storageKey: first.storageKey, width: 300, height: 200 });
    await expect(undoEdits({ id: first.id }, boss)).rejects.toThrow(/already/);
    await expect(saveEdit({ id: first.id, buffer: Buffer.from("%PDF-1.4"), as: "same" }, boss)).rejects.toThrow();
  }, 90_000);
});
