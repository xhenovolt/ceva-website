"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { buttonClass } from "./styles";
import { PICTURES, sendFile, VIDEOS } from "./upload";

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
      const { problem } = await sendFile(file, folderId, (part) => mark(index, `Uploading, ${Math.round(part * 100)}%`));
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
      <input ref={input} id="files" type="file" multiple accept={`${PICTURES},${VIDEOS},application/pdf`} className="peer sr-only" disabled={busy} onChange={(e) => upload([...e.target.files])} suppressHydrationWarning />
      <label htmlFor="files" className={`${buttonClass} inline-flex cursor-pointer items-center peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-60`}>
        {busy ? "Uploading…" : "Choose files"}
      </label>
      <p className="mt-2 text-sm text-dim">Or drop them here. Pictures or PDFs up to 20 MB each, and videos up to 60 MB. Short videos open faster on a phone. Location data is removed from photos and videos.</p>
      <ul aria-live="polite" className="mt-2 text-sm">
        {items.map((item, i) => (
          <li key={i} className="break-words">{item.name}: <span className={item.bad ? "font-semibold text-bad" : ""}>{item.state}</span></li>
        ))}
      </ul>
    </div>
  );
}
