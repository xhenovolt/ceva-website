"use client";

import { useEffect } from "react";
import { buttonClass, Notice } from "./fields";

export const quietButton = "min-h-11 rounded border border-slate-500 bg-white px-3 py-2 font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-blue-700 disabled:opacity-60 aria-disabled:opacity-40 aria-pressed:border-blue-800 aria-pressed:bg-blue-50 aria-pressed:text-blue-900";

/** Asks before leaving with work that is not published. */
export function useUnsaved(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

export function StudioBar({ title, dirty, busy, onPublish, state, children }) {
  return (
    <div className="sticky top-0 z-[70] border-b border-slate-300 bg-white px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="mr-auto text-xl font-bold">{title}</h1>
        <span className="text-sm">{dirty ? "Changes not published yet" : "Same as the website"}</span>
        {children}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load lets the browser warn about unsaved work */}
        <a href="/admin" className="py-2 text-blue-800 underline">Leave</a>
        <button type="button" className={buttonClass} disabled={busy || !dirty} onClick={onPublish}>{busy ? "Saving…" : "Publish"}</button>
      </div>
      <div className={state?.message ? "mt-2" : ""}><Notice state={state} /></div>
    </div>
  );
}

/** Versions published before. Opening one changes nothing on the website until it is published. */
export function HistoryList({ history, onOpen }) {
  if (!history.length) return <p>Nothing yet. A copy is kept each time someone publishes.</p>;
  return (
    <ul className="divide-y divide-slate-300">
      {history.map((v) => (
        <li key={v.id} className="flex items-center justify-between gap-3 py-2">
          <span>{v.when}{v.who && ` · ${v.who}`}</span>
          <button type="button" className={quietButton} onClick={() => onOpen(v.data)} aria-label={`Open the version from ${v.when}`}>Open</button>
        </li>
      ))}
    </ul>
  );
}

/** Runs a server action, and says so plainly when the connection fails. */
export const attempt = (promise) => promise.catch(() => ({ ok: false, message: "Nothing was saved. Check your connection and try again." }));
