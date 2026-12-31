import { afterAll, expect, it } from "vitest";
import { addPhotoLink } from "@/lib/media/links";
import { finishVideo, openLink, startVideo } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";

const box = (type, body) => { const head = Buffer.alloc(8); head.writeUInt32BE(body.length + 8); head.write(type, 4, "latin1"); return Buffer.concat([head, body]); };
const film = Buffer.concat([box("ftyp", Buffer.from("isom")), box("moov", box("trak", Buffer.from("avc1")))]);
let media;

afterAll(async () => {
  if (media) {
    await getStorage().delete(media.storageKey);
    await prisma.auditLog.deleteMany({ where: { entityType: "media", entityId: media.id } });
    await prisma.media.delete({ where: { id: media.id } });
  }
  await prisma.$disconnect();
});

// Sends a tiny file the way a browser does, and removes only what it made.
it("takes a video straight to the bucket, checks it, and keeps it private", async () => {
  const staff = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
  const { id, target } = await startVideo();
  const body = new FormData();
  for (const [name, value] of Object.entries(target.fields)) body.set(name, value);
  body.set("file", new File([film], "x.mp4"));
  const sent = await fetch(target.url, { method: target.method, body, headers: { Origin: "https://example.com" } });
  expect(sent.ok).toBe(true);
  expect(sent.headers.get("access-control-allow-origin")).toBeTruthy();
  media = await finishVideo({ id, filename: "check.mp4", width: 16, height: 9 }, staff.id);
  expect(media).toMatchObject({ mimeType: "video/mp4", consent: "UNCONFIRMED", hasPeople: true });
  const part = await fetch(await openLink(media.storageKey, 60), { headers: { Range: "bytes=4-7" } });
  expect([part.status, await part.text(), part.headers.get("content-type")]).toEqual([206, "ftyp", "video/mp4"]);
  await expect(finishVideo({ id, filename: "again.mp4", width: null, height: null }, staff.id)).rejects.toThrow(/did not arrive/);
});

it("keeps only the address of a linked photo, and keeps it private", async () => {
  const staff = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
  const address = `https://example.org/check-${crypto.randomUUID()}.jpg`;
  const linked = await addPhotoLink({ address, width: 40, height: 30 }, staff.id);
  try {
    expect(linked).toMatchObject({ storageKey: address, mimeType: "image/link", consent: "UNCONFIRMED" });
    expect((await addPhotoLink({ address, width: 40, height: 30 }, staff.id)).id).toBe(linked.id);
    await expect(addPhotoLink({ address: "https://www.facebook.com/photo/?fbid=1", width: null, height: null }, staff.id)).rejects.toThrow(/address of a post/);
  } finally {
    await prisma.auditLog.deleteMany({ where: { entityType: "media", entityId: linked.id } });
    await prisma.media.delete({ where: { id: linked.id } });
  }
});
