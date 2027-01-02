"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { matchScreens } from "@/lib/admin/screens";
import { Icon } from "./icons";

const WAIT = 220;
const FAILED = { failed: true, groups: [] };

/** One box that opens any screen, starts anything new, and finds pages, photos and words. Ctrl K or / opens it. */
export function Search({ screens, make, find }) {
  const router = useRouter();
  const id = useId();
  const dialog = useRef(null);
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  // What the server answered, and for which words.
  const [answer, setAnswer] = useState({ for: "", groups: [] });
  const q = typed.trim();
  const asks = q.length > 1;

  useEffect(() => {
    function keys(event) {
      const writing = event.target.closest?.("input, textarea, select, [contenteditable=true]");
      const wanted = ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") || (event.key === "/" && !writing && !event.ctrlKey && !event.altKey && !event.metaKey);
      if (!wanted || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      dialog.current?.showModal();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);

  useEffect(() => {
    if (!asks) return;
    let old = false;
    const timer = setTimeout(async () => {
      const result = await find(q).catch(() => FAILED);
      if (!old) setAnswer({ for: q, groups: result.groups ?? [], failed: result.failed || result.ok === false });
    }, WAIT);
    return () => { old = true; clearTimeout(timer); };
  }, [q, asks, find]);

  const waiting = asks && answer.for !== q;
  const groups = [
    { title: "Start something new", rows: matchScreens(make, q) },
    { title: "Open a screen", rows: matchScreens(screens, q) },
    ...(asks ? answer.groups : []),
  ].filter((group) => group.rows.length);
  const rows = groups.flatMap((group) => group.rows);
  const chosen = Math.min(at, rows.length - 1);

  function open(row) {
    if (!row) return;
    dialog.current.close();
    router.push(row.href);
  }
  function keys(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && rows.length) {
      event.preventDefault();
      const next = (chosen + step + rows.length) % rows.length;
      setAt(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter") { event.preventDefault(); open(rows[chosen]); }
  }
  let n = -1;
  return (
    <>
      <button suppressHydrationWarning type="button" aria-keyshortcuts="Control+K" onClick={() => dialog.current.showModal()} className="adm-find">
        <Icon name="search" /><span className="max-sm:sr-only">Search or go to…</span><span aria-hidden="true" className="adm-key ml-auto max-md:hidden">Ctrl K</span>
      </button>
      <dialog ref={dialog} aria-label="Search the admin area" className="adm-search" onClose={() => { setTyped(""); setAt(0); }} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="flex items-center gap-3 border-b border-line pl-5 pr-3">
          <Icon name="search" className="size-6 text-brand" />
          <input role="combobox" aria-label="Search pages, photos, words and screens" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={rows.length ? `${id}-${chosen}` : undefined} autoFocus autoComplete="off" spellCheck="false" maxLength={80} placeholder="Pages, photos, words or screens" value={typed} onChange={(event) => { setTyped(event.target.value); setAt(0); }} onKeyDown={keys} />
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close search" className="grid size-11 cursor-pointer place-items-center rounded-full text-dim hover:bg-soft hover:text-ink"><Icon name="close" /></button>
        </div>
        <ul id={`${id}-list`} role="listbox" aria-label="What was found" tabIndex={-1}>
          {groups.map((group) => [
            <li key={group.title} role="presentation">{group.title}</li>,
            ...group.rows.map((row) => {
              n += 1;
              const mine = n;
              return (
                <li key={group.title + row.href} id={`${id}-${mine}`} role="option" aria-selected={mine === chosen} onClick={() => open(row)} onPointerMove={() => { if (mine !== chosen) setAt(mine); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
                  <span className="adm-tile">{row.picture ? <img src={row.picture} alt="" /> : <Icon name={row.icon} />}</span>
                  <span className="min-w-0"><span className="block truncate font-semibold">{row.label}</span>{row.note && <span className="block truncate text-sm text-dim">{row.note}</span>}</span>
                </li>
              );
            }),
          ])}
        </ul>
        <p role="status" className="empty:hidden border-t border-line px-5 py-3 text-sm text-dim">{waiting ? "Looking through pages, photos and words…" : asks && answer.failed ? "Pages and photos could not be searched. Check your connection and try again." : q && !rows.length ? `Nothing found for “${q}”.` : ""}</p>
      </dialog>
    </>
  );
}
