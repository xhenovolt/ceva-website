import { MAX_UPLOAD_BYTES, MAX_VIDEO_BYTES } from "@/lib/media/rules";

export const PICTURES = "image/jpeg,image/png,image/webp,image/avif,image/gif";
export const VIDEOS = "video/mp4,video/quicktime,video/webm,.mov";
const MAX_EDGE = 2400;
/** The host refuses bigger requests than 4.5 MB, so bigger files go straight to the bucket. */
const THROUGH_WEBSITE = 4_000_000;

/** Shrinks big photos on the device first, which saves the sender's mobile data. */
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 1_500_000) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
    return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
  } catch {
    return file;
  }
}

const AGAIN = "The connection dropped. Please try this file again.";

/** Reads how wide and high a video is. Nulls when this device cannot tell. */
function measure(file) {
  return new Promise((resolve) => {
    const film = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = () => { clearTimeout(timer); resolve({ width: film.videoWidth || null, height: film.videoHeight || null }); URL.revokeObjectURL(url); };
    const timer = setTimeout(done, 20_000);
    film.preload = "metadata";
    film.onloadedmetadata = done;
    film.onerror = done;
    film.src = url;
  });
}

/** Sends a file straight to the bucket. `onPart` hears how much has gone, from 0 to 1. */
function put({ method, url, fields, headers }, file, onPart) {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open(method, url);
    for (const [name, value] of Object.entries(headers ?? {})) request.setRequestHeader(name, value);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onPart?.(event.loaded / event.total); };
    request.onload = () => resolve(request.status < 300);
    request.onerror = () => resolve(false);
    if (method === "PUT") return request.send(file);
    const body = new FormData();
    for (const [name, value] of Object.entries(fields)) body.set(name, value);
    body.set("file", file);
    request.send(body);
  });
}

/** `kind` is "video", or "file" for a picture or PDF. */
async function sendStraight(kind, file, name, folderId, onPart) {
  const ask = async (input) => {
    const response = await fetch("/api/media/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const answer = await response.json().catch(() => null);
    return response.ok && answer ? answer : { problem: answer?.message ?? "The upload failed. Please try again.", failed: true };
  };
  try {
    const place = await ask({ step: "start", kind, size: file.size });
    if (place.failed) return place;
    if (!(await put(place.target, file, onPart))) return { problem: AGAIN };
    const saved = await ask({ step: "finish", kind, id: place.id, filename: name, folderId: folderId || null, ...(kind === "video" && await measure(file)) });
    return saved.failed ? saved : { file: saved };
  } catch {
    return { problem: AGAIN };
  }
}

/** Sends one file to the library. Big files report how far they are to `onPart`. Returns `{ file }`, or `{ problem }` in plain words. */
export async function sendFile(file, folderId, onPart) {
  if (file.type.startsWith("video/") || /\.(mov|mp4|webm)$/i.test(file.name)) {
    if (file.size > MAX_VIDEO_BYTES) return { problem: "This video is too big. The limit is 60 MB. Shorten it, or put it on YouTube and paste the address." };
    return sendStraight("video", file, file.name, folderId, onPart);
  }
  const ready = await shrink(file);
  if (ready.size > MAX_UPLOAD_BYTES) return { problem: "This file is too big. The limit is 20 MB." };
  if (ready.size > THROUGH_WEBSITE) return sendStraight("file", ready, file.name, folderId, onPart);
  const body = new FormData();
  body.set("file", ready, file.name);
  if (folderId) body.set("folderId", folderId);
  try {
    const response = await fetch("/api/media/upload", { method: "POST", body });
    const answer = await response.json().catch(() => null);
    return response.ok && answer ? { file: answer } : { problem: answer?.message ?? "The upload failed. Please try again." };
  } catch {
    return { problem: "The connection dropped. Please try this file again." };
  }
}
