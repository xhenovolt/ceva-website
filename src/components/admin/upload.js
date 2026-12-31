import { MAX_UPLOAD_BYTES } from "@/lib/media/rules";

export const PICTURES = "image/jpeg,image/png,image/webp,image/avif,image/gif";
const MAX_EDGE = 2400;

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

/** Sends one file to the library. Returns `{ file }`, or `{ problem }` in plain words. */
export async function sendFile(file, folderId) {
  const ready = await shrink(file);
  if (ready.size > MAX_UPLOAD_BYTES) return { problem: "This file is too big. The limit is 20 MB." };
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
