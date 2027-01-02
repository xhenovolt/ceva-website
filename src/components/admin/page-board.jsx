"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icons";
import { Reminder } from "./reminder";
import { StateBadge } from "./ui";

export const SHOW = { all: "All", live: "Live", changed: "Changes to publish", draft: "Drafts" };
const fits = { all: () => true, live: (p) => p.live, changed: (p) => p.live && p.changed, draft: (p) => !p.live };

/** All pages as cards, which narrow down while someone types. */
export function PageBoard({ pages, mayEdit, start = "all" }) {
  const [typed, setTyped] = useState("");
  const [show, setShow] = useState(start);
  const q = typed.trim().toLowerCase();
  const found = pages.filter((p) => fits[show](p) && `${p.title} ${p.path}`.toLowerCase().includes(q));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="adm-find cursor-text! grow basis-60"><Icon name="search" /><span className="sr-only">Find a page</span><input suppressHydrationWarning type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Find a page" className="min-w-0 grow bg-transparent py-2 text-base text-ink outline-none" /></label>
        <div role="group" aria-label="Which pages" className="adm-tabs">
          {Object.entries(SHOW).map(([key, words]) => <button key={key} suppressHydrationWarning type="button" aria-pressed={show === key} onClick={() => setShow(key)} className="adm-tab cursor-pointer gap-2">{words}<span className="font-normal">{pages.filter(fits[key]).length}</span></button>)}
        </div>
      </div>
      <p role="status" className={found.length ? "sr-only" : "adm-card py-10 text-center text-dim"}>{found.length ? `${found.length} ${found.length === 1 ? "page" : "pages"}` : "No page matches."}</p>
      <ul className="adm-shots">
        {found.map((page) => (
          <li key={page.id} className="adm-shot">
            <div aria-hidden="true" className="adm-cover">
              {page.title[0]}
              {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
              {page.cover && <img src={page.cover} alt="" loading="lazy" onError={(event) => event.currentTarget.remove()} />}
            </div>
            <div className="flex grow flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold leading-snug wrap-anywhere">{page.title}</h2>
                  <p className="break-all text-sm text-dim">{page.path}</p>
                </div>
                <Link href={`/admin/pages/${page.id}`} aria-label={`Settings and history of ${page.title}`} title="Settings and history" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-dim hover:bg-soft hover:text-ink"><Icon name="settings" /></Link>
              </div>
              <p><StateBadge live={page.live} changed={page.changed} scheduled={page.scheduled && "Scheduled"} /></p>
              {page.note && <Reminder kind="page" id={page.id} text={page.note} mayClear={mayEdit} />}
              <div className="mt-auto flex flex-wrap gap-1 pt-2">
                {mayEdit && <Link href={`/admin/pages/${page.id}/edit`} className="adm-btn adm-btn-main">Edit<span className="sr-only"> {page.title}</span></Link>}
                {mayEdit && <Link href={`/admin/pictures/${page.id}`} className="adm-btn adm-btn-soft">Pictures<span className="sr-only"> of {page.title}</span></Link>}
                <Link href={`/admin/pages/${page.id}/preview`} className="adm-btn adm-btn-ghost">Preview<span className="sr-only"> {page.title}</span></Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
