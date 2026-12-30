import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { findUses, saveUpload } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";

const app = process.env.TEST_APP_URL ?? "http://localhost:3000";
const file = process.env.TEST_IMAGE;
let media;

// Uses a real record and a real file, and removes only what it made.
describe.skipIf(!file)("media, end to end", () => {
  afterAll(async () => {
    if (media) {
      await getStorage().delete(media.storageKey);
      await prisma.auditLog.deleteMany({ where: { entityType: "media", entityId: media.id } });
      await prisma.media.delete({ where: { id: media.id } });
    }
    await prisma.$disconnect();
  });

  it("stays private until described and consented, and goes private again when consent is withdrawn", async () => {
    const status = async (query = "") => (await fetch(`${app}/media/${media.id}${query}`)).status;
    const set = (data) => prisma.media.update({ where: { id: media.id }, data });
    const staff = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
    media = await saveUpload({ buffer: readFileSync(file), filename: "live-check.jpg", staffId: staff.id });
    expect(media).toMatchObject({ consent: "UNCONFIRMED", hasPeople: true, alt: "" });
    expect(await status()).toBe(404);
    await set({ consent: "NOT_NEEDED" });
    expect(await status()).toBe(404);
    await set({ alt: "CEVA logo" });
    const open = await fetch(`${app}/media/${media.id}?w=320&ratio=1x1`);
    expect(open.status).toBe(200);
    expect(open.headers.get("content-type")).toBe("image/webp");
    expect(await status("?w=99999")).toBe(400);
    await set({ consent: "REFUSED" });
    expect(await status()).toBe(404);
    expect(await findUses(media.id)).toEqual([]);
  });

  it("refuses uploads from people who are not signed in, and from other sites", async () => {
    const body = () => { const f = new FormData(); f.set("file", new File(["x"], "x.jpg")); return f; };
    expect((await fetch(`${app}/api/media/upload`, { method: "POST", body: body(), headers: { origin: app } })).status).toBe(401);
    expect((await fetch(`${app}/api/media/upload`, { method: "POST", body: body(), headers: { origin: "https://evil.example" } })).status).toBe(403);
  });
});
