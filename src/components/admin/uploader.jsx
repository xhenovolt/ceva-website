"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MAX_UPLOAD_BYTES } from "@/lib/media/rules";
import { buttonClass } from "./styles";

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

async function send(file, folderId) {
  const ready = await shrink(file);
  if (ready.size > MAX_UPLOAD_BYTES) return "This file is too big. The limit is 20 MB.";
  const body = new FormData();
  body.set("file", ready, file.name);
  if (folderId) body.set("folderId", folderId);
  try {
    const response = await fetch("/api/media/upload", { method: "POST", body });
    if (response.ok) return null;
    return (await response.json().catch(() => null))?.message ?? "The upload failed. Please try again.";
  } catch {
    return "The connection dropped. Please try this file again.";
  }
}

export function Uploader({ folderId }) {
  const router = useRouter();
  const input = useRef(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  async function upload(files) {
    if (!files.length || busy) return;
    setBusy(true);
    setItems(files.map((f) => ({ name: f.name, state: "Waiting" })));
    const mark = (index, state, bad) => setItems((all) => all.map((item, i) => (i === index ? { ...item, state, bad } : item)));
    for (const [index, file] of files.entries()) {
      mark(index, "Uploading…");
      const problem = await send(file, folderId);
      mark(index, problem ?? "Uploaded", Boolean(problem));
    }
    if (input.current) input.current.value = "";
    setBusy(false);
    router.refresh();
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); upload([...e.dataTransfer.files]); }}
      className={`rounded-2xl border-2 border-dashed p-6 text-center ${over ? "border-brand bg-brand-soft" : "border-edge bg-panel"}`}
    >
      <input ref={input} id="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,application/pdf" className="peer sr-only" disabled={busy} onChange={(e) => upload([...e.target.files])} suppressHydrationWarning />
      <label htmlFor="files" className={`${buttonClass} inline-flex cursor-pointer items-center peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-60`}>
        {busy ? "Uploading…" : "Choose files"}
      </label>
      <p className="mt-2 text-sm text-dim">Or drop them here. Pictures or PDFs, up to 20 MB each. Location data is removed from photos.</p>
      <ul aria-live="polite" className="mt-2 text-sm">
        {items.map((item, i) => (
          <li key={i} className="break-words">{item.name}: <span className={item.bad ? "font-semibold text-bad" : ""}>{item.state}</span></li>
        ))}
      </ul>
    </div>
  );
}
