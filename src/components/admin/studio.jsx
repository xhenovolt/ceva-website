"use client";

import { useEffect } from "react";
import { Notice } from "./fields";
import { buttonClass, quietButton } from "./styles";
import { Badge } from "./ui";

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
    <div className="sticky top-0 z-[70] border-b border-line bg-panel px-4 py-3 md:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="mr-auto text-xl font-bold">{title}</h1>
        <Badge tone={dirty ? "warn" : "good"}>{dirty ? "Changes not published yet" : "Same as the website"}</Badge>
        {children}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load lets the browser warn about unsaved work */}
        <a href="/admin" className="adm-btn adm-btn-ghost">Leave</a>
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
    <ul className="divide-y divide-line">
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
