"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

const WIDE = { computer: 1280, phone: 390 };

/** The real website, small. Staff can look at any live page here, as a computer or a phone shows it, and go straight to changing it. */
export function WebsiteNow({ pages, mayEdit }) {
  const [id, setId] = useState(pages[0].id);
  const [size, setSize] = useState("computer");
  const [ready, setReady] = useState("");
  const view = useRef(null);
  const page = pages.find((p) => p.id === id) ?? pages[0];
  const shown = `${page.id} ${size}`;

  useEffect(() => {
    const fit = new ResizeObserver(([entry]) => view.current?.style.setProperty("--s", entry.contentRect.width / WIDE[size]));
    fit.observe(view.current);
    return () => fit.disconnect();
  }, [size]);

  // Shows the page as soon as its words are there. Waiting for every photo takes too long on a slow line.
  useEffect(() => {
    const timer = setInterval(() => {
      const inside = view.current?.querySelector("iframe")?.contentDocument;
      if (!inside?.body?.childElementCount || inside.URL === "about:blank" || inside.readyState === "loading") return;
      setReady(shown);
      clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [shown]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="adm-screen" data-size={size}>
        <p><span aria-hidden="true" className="flex gap-1.5">{["#94184f", "#e2631b", "#ffd34d"].map((c) => <span key={c} className="size-3 rounded-full" style={{ background: c }} />)}</span><span className="min-w-0 truncate">cevacdo.org{page.path === "/" ? "" : page.path}</span></p>
        <div ref={view} className="adm-view" data-ready={ready === shown}>
          {/* Without scripts nothing pops up, plays or counts a visit, and it loads much faster. */}
          <iframe key={shown} src={page.path} title={`${page.title}, as visitors see it`} sandbox="allow-same-origin" tabIndex={-1} onLoad={() => setReady(shown)} />
          {mayEdit
            ? <Link href={`/admin/pages/${page.id}/edit`} className="adm-over"><span className="adm-pill adm-pill-sun"><Icon name="edit" />Edit {page.title}</span></Link>
            : <a href={page.path} target="_blank" rel="noreferrer" className="adm-over"><span className="adm-pill adm-pill-sun"><Icon name="open" />Open {page.title}</span></a>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select suppressHydrationWarning aria-label="Page to look at" value={page.id} onChange={(event) => setId(event.target.value)} className="adm-pill min-w-0 grow basis-40 *:bg-panel *:text-ink">
          {pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        {["computer", "phone"].map((key) => <button key={key} suppressHydrationWarning type="button" aria-pressed={size === key} onClick={() => setSize(key)} aria-label={`As on a ${key}`} title={`As on a ${key}`} className="adm-pill"><Icon name={key} /></button>)}
        {mayEdit && <Link href={`/admin/pages/${page.id}/edit`} className="adm-pill"><Icon name="edit" />Edit</Link>}
        {mayEdit && <Link href={`/admin/pictures/${page.id}`} className="adm-pill"><Icon name="pictures" />Pictures</Link>}
      </div>
    </div>
  );
}
