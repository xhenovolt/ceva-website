import "server-only";
import { randomUUID } from "node:crypto";
import { audit } from "../audit";
import { UserError } from "../errors";
import { prisma } from "../prisma";
import { isShortVideo, mustCopy, photoAddress, videoSource } from "./address";
import { MAX_UPLOAD_BYTES } from "./rules";
import { saveUpload } from "./store";

const nameFrom = (url) => {
  const { hostname, pathname } = new URL(url);
  let name = pathname.split("/").at(-1);
  try { name = decodeURIComponent(name); } catch { /* keep it as it is */ }
  return /\.\w{3,4}$/.test(name) ? name.slice(-150) : `Photo from ${hostname}`;
};

/** Reads an answer up to a limit, so that a huge file cannot fill the memory. */
async function readUpTo(response, limit) {
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    if (size > limit) throw new UserError("This photo is too big. The limit is 20 MB.");
    parts.push(part);
  }
  return Buffer.concat(parts);
}

/** Photos on Facebook and Instagram. Only their own picture servers are ever asked. */
async function copyPhoto(url, staffId) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!response?.ok) throw new UserError("Facebook does not give this photo out any more. Copy its address again, or save the photo and upload it.");
  return saveUpload({ buffer: await readUpTo(response, MAX_UPLOAD_BYTES), filename: nameFrom(url), staffId });
}

/**
 * Adds a photo that stays where it is on the internet. The library keeps only its address,
 * and like every new photo it is private until it has a description and a consent decision.
 */
export async function addPhotoLink({ address, width, height }, staffId) {
  const { url, problem } = photoAddress(address);
  if (problem) throw new UserError(problem);
  if (mustCopy(url)) return copyPhoto(url, staffId);
  const before = await prisma.media.findUnique({ where: { storageKey: url } });
  if (before && !before.deletedAt) return before;
  if (before) throw new UserError("This photo is in the trash. Put it back from there to use it again.");
  return prisma.$transaction(async (tx) => {
    const media = await tx.media.create({ data: { id: randomUUID(), storageKey: url, filename: nameFrom(url), mimeType: "image/link", size: 0, width, height, hasPeople: true, consent: "UNCONFIRMED" } });
    await audit({ staffId, action: "upload", entityType: "media", entityId: media.id, summary: `Linked ${media.filename}` }, tx);
    return media;
  });
}

/** Follows the short address that an app gives, as far as a real video address. Only TikTok and Facebook are ever asked. */
export async function openShortVideo(address) {
  let at = address;
  for (let step = 0; step < 4 && isShortVideo(at); step++) {
    const response = await fetch(at.replace(/^http:/, "https:"), { redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
    const next = response?.headers.get("location");
    if (!next) break;
    at = new URL(next, at).href;
  }
  const url = new URL(at);
  // Only what names the video is kept, not who shared it.
  const clean = url.searchParams.has("v") ? `${url.origin}${url.pathname}?v=${url.searchParams.get("v")}` : `${url.origin}${url.pathname}`;
  if (!videoSource(clean)) throw new UserError("This short address did not lead to a video that everyone can see. Open the video in a browser and copy the address from the top of the window.");
  return clean;
}
