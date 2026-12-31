"use client";

import { useRef, useState } from "react";
import { mediaUrl } from "@/lib/media/rules";
import { buttonClass, inputClass } from "./styles";

const quiet = "min-h-11 rounded border border-slate-500 bg-white px-3 text-slate-900";

/** Chooses a picture or PDF from the media library, for the page editor. */
export function MediaField({ kind, label, value, onChange }) {
  const dialog = useRef(null);
  const [files, setFiles] = useState(null);
  const [problem, setProblem] = useState("");
  const isFile = kind === "file";

  async function search(q = "") {
    setProblem("");
    try {
      const response = await fetch(`/api/media?${new URLSearchParams({ kind, q })}`);
      const body = await response.json();
      if (response.ok) setFiles(body); else setProblem(body.message);
    } catch {
      setProblem("The library could not be loaded. Check your connection and try again.");
    }
  }

  function choose({ problem: _problem, ...file }) {
    onChange(file);
    dialog.current.close();
  }

  return (
    <div className="text-base text-slate-900">
      <p className="mb-1 text-sm font-semibold">{label}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
      {value && !isFile && <img src={mediaUrl(value.id, { w: 320, v: value.v })} alt={value.alt} className="mb-2 max-h-40 rounded" />}
      {value && isFile && <p className="mb-2 break-words">{value.filename}</p>}
      <div className="flex gap-2">
        <button type="button" className={quiet} onClick={() => { dialog.current.showModal(); search(); }}>{value ? "Change" : isFile ? "Choose a PDF" : "Choose a picture"}</button>
        {value && <button type="button" className={quiet} onClick={() => onChange(null)}>Remove</button>}
      </div>
      <dialog ref={dialog} aria-label={isFile ? "Choose a PDF" : "Choose a picture"} className="m-auto w-[min(56rem,94vw)] rounded p-5 text-slate-900 backdrop:bg-black/60">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="grow font-semibold">Search
            <input type="search" className={inputClass} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(e.currentTarget.value); } }} onChange={(e) => { if (!e.target.value) search(); }} />
          </label>
          <a href="/admin/media" target="_blank" rel="noreferrer" className="py-2 text-blue-800 underline">Upload new files</a>
          <button type="button" className={buttonClass} onClick={() => dialog.current.close()}>Close</button>
        </div>
        <p role="status">{problem || (!files ? "Loading…" : files.length ? "" : "Nothing found. Upload a file first, then search again.")}</p>
        <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
          {(files ?? []).map((file) => (
            <li key={file.id}>
              <button type="button" onClick={() => choose(file)} className="w-full rounded border border-slate-300 p-1 text-left hover:border-blue-800">
                {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
                {!isFile && <img src={mediaUrl(file.id, { w: 320, ratio: "4x3", v: file.v })} alt={file.alt} loading="lazy" className="aspect-4/3 w-full object-cover" />}
                <span className="block break-words text-sm">{file.filename}</span>
                {file.problem && <span className="block text-sm text-amber-900">Private. {file.problem}</span>}
              </button>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  );
}
