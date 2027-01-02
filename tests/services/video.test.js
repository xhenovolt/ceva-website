import sharp from "sharp";
import { afterAll, expect, it } from "vitest";
import { addPhotoLink } from "@/lib/media/links";
import { coverKey } from "@/lib/media/rules";
import { finishFile, openLink, readFile, startFile } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";

const box = (type, body) => { const head = Buffer.alloc(8); head.writeUInt32BE(body.length + 8); head.write(type, 4, "latin1"); return Buffer.concat([head, body]); };
const film = Buffer.concat([box("ftyp", Buffer.from("isom")), box("moov", box("trak", Buffer.from("avc1")))]);
const made = [];
const dot = async () => (await sharp({ create: { width: 16, height: 9, channels: 3, background: "#123456" } }).png().toBuffer()).toString("base64");

async function send(target, body) {
  const form = new FormData();
  for (const [name, value] of Object.entries(target.fields)) form.set(name, value);
  form.set("file", new File([body], "x"));
  return fetch(target.url, { method: target.method, body: form, headers: { Origin: "https://example.com" } });
}

afterAll(async () => {
  for (const media of made) {
    await getStorage().delete(media.storageKey);
    if (media.hasCover) await getStorage().delete(coverKey(media.storageKey));
    await prisma.auditLog.deleteMany({ where: { entityType: "media", entityId: media.id } });
    await prisma.media.delete({ where: { id: media.id } });
  }
  await prisma.$disconnect();
}, 60_000);

// Sends a tiny file the way a browser does, and removes only what it made.
it.concurrent("takes a video straight to the bucket, checks it, and keeps it private", async () => {
  const staff = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
  const { id, target } = await startFile("video");
  const sent = await send(target, film);
  expect(sent.ok).toBe(true);
  expect(sent.headers.get("access-control-allow-origin")).toBeTruthy();
  const media = await finishFile({ kind: "video", id, filename: "check.mp4", width: 16, height: 9, cover: `data:image/png;base64,${await dot()}` }, staff.id);
  made.push(media);
  expect(media).toMatchObject({ mimeType: "video/mp4", consent: "UNCONFIRMED", hasPeople: true, hasCover: true });
  expect((await readFile(coverKey(media.storageKey))).toString("latin1", 8, 12)).toBe("WEBP");
  const part = await fetch(await openLink(media.storageKey, 60), { headers: { Range: "bytes=4-7" } });
  expect([part.status, await part.text(), part.headers.get("content-type")]).toEqual([206, "ftyp", "video/mp4"]);
  await expect(finishFile({ kind: "video", id, filename: "again.mp4", width: null, height: null }, staff.id)).rejects.toThrow(/did not arrive/);
}, 280_000);

it.concurrent("takes a PDF straight to the bucket, and refuses what is not a picture or PDF", async () => {
  const staff = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
  const [big, wrong] = await Promise.all([startFile("file"), startFile("file")]);
  const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(50_000, " ")]);
  const sent = await Promise.all([send(big.target, pdf), send(wrong.target, Buffer.from("<html>"))]);
  expect(sent.map((r) => r.ok)).toEqual([true, true]);
  const file = await finishFile({ kind: "file", id: big.id, filename: "check.pdf" }, staff.id);
  made.push(file);
  expect(file).toMatchObject({ mimeType: "application/pdf", size: pdf.length });
  await expect(finishFile({ kind: "file", id: wrong.id, filename: "x.jpg" }, staff.id)).rejects.toThrow(/not allowed/);
}, 280_000);

it.concurrent("keeps only the address of a linked photo, and keeps it private", async () => {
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
}, 280_000);
