"use client";

import { useState } from "react";
import { publishMenu } from "@/app/admin/(editor)/menus/actions";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { DEFAULT_MENUS, linkToPages, resolveMenus } from "@/lib/menu";
import { inputClass } from "./fields";
import { attempt, HistoryList, quietButton, StudioBar, useUnsaved } from "./studio";

const TABS = { header: "Main menu", footer: "Footer" };
const small = `${quietButton} min-w-11 text-sm`;

/** Keys let React follow an entry while it moves. They are never saved. */
const withKeys = (menu) => ({ ...menu, items: menu.items.map((item, i) => ({ ...item, key: `${i}`, ...(item.items && { items: item.items.map((sub, n) => ({ ...sub, key: `${i}-${n}` })) }) })) });
const plain = (menu) => JSON.parse(JSON.stringify(menu, (name, value) => (name === "key" ? undefined : value)));
const same = (a, b) => JSON.stringify(plain(a)) === JSON.stringify(plain(b));
const newLink = () => ({ key: crypto.randomUUID(), label: "", page: "", href: "" });
const move = (items, from, by) => {
  const next = [...items];
  next.splice(from + by, 0, ...next.splice(from, 1));
  return next;
};
const replace = (items, i, item) => items.map((old, n) => (n === i ? item : old));

function LinkFields({ item, pages, onChange }) {
  // An address box shows once someone chooses it, even while it is still empty.
  const [typing, setTyping] = useState(Boolean(item.href));
  function choose(value) {
    setTyping(value === "address");
    const page = value === "address" ? "" : value;
    const title = pages.find((p) => p.id === page)?.title;
    onChange({ ...item, page, href: "", label: item.label || title?.slice(0, 40) || "" });
  }
  return (
    <div className="grid basis-full gap-2 sm:flex-1 sm:basis-0 sm:grid-cols-2">
      <input suppressHydrationWarning aria-label="Words in the menu" placeholder="Words in the menu" value={item.label} maxLength={40} onChange={(e) => onChange({ ...item, label: e.target.value })} className={inputClass} />
      <select suppressHydrationWarning aria-label={`Where ${item.label || "this link"} leads`} value={typing ? "address" : item.page} onChange={(e) => choose(e.target.value)} className={inputClass}>
        <option value="" disabled>Choose a page</option>
        {item.page && !pages.some((p) => p.id === item.page) && <option value={item.page} disabled>A page that was removed</option>}
        {pages.map((page) => <option key={page.id} value={page.id}>{page.title}{!page.live && " (not live, so hidden)"}</option>)}
        <option value="address">Another address…</option>
      </select>
      {typing && <input suppressHydrationWarning aria-label={`Address for ${item.label || "this link"}`} placeholder="https://…" value={item.href} maxLength={500} onChange={(e) => onChange({ ...item, page: "", href: e.target.value })} className={`${inputClass} sm:col-start-2`} />}
    </div>
  );
}

function Tools({ name, i, count, onMove, onRemove }) {
  const button = (label, sign, by, off) => (
    <button type="button" className={small} aria-disabled={off} aria-label={`Move ${name} ${label}`} onClick={() => { if (!off) onMove(by); }}>{sign}</button>
  );
  return (
    <span className="flex gap-1">
      {button("up", "↑", -1, i === 0)}
      {button("down", "↓", 1, i === count - 1)}
      <button type="button" className={`${small} text-red-800`} aria-label={`Remove ${name}`} onClick={onRemove}>Remove</button>
    </span>
  );
}

function Entries({ items, pages, onChange, listName }) {
  return items.map((item, i) => {
    const set = (next) => onChange(replace(items, i, next));
    const name = item.label || "this entry";
    const tools = <Tools name={name} i={i} count={items.length} onMove={(by) => onChange(move(items, i, by))} onRemove={() => onChange(items.filter((_, n) => n !== i))} />;
    if (!item.items) {
      return <li key={item.key} className="flex flex-wrap items-start gap-2 py-3"><LinkFields item={item} pages={pages} onChange={set} />{tools}</li>;
    }
    return (
      <li key={item.key} className="py-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex-1 font-semibold">{listName}
            <input suppressHydrationWarning value={item.label} maxLength={40} onChange={(e) => set({ ...item, label: e.target.value })} className={`${inputClass} font-normal`} />
          </label>
          {tools}
        </div>
        <ul className="ml-3 border-l-4 border-slate-300 pl-4 sm:ml-6"><Entries items={item.items} pages={pages} onChange={(next) => set({ ...item, items: next })} /></ul>
        <button type="button" className={`${quietButton} ml-3 sm:ml-6`} onClick={() => set({ ...item, items: [...item.items, newLink()] })}>Add a link to {item.label || "this list"}</button>
      </li>
    );
  });
}

export function MenuStudio({ work, settings, look }) {
  const { pages } = work;
  const [tab, setTab] = useState("header");
  const [live, setLive] = useState({ header: work.header, footer: work.footer });
  const [menus, setMenus] = useState(() => ({ header: withKeys(work.header.menu), footer: withKeys(work.footer.menu) }));
  // Opening another version starts the rows afresh, so their boxes match it.
  const [round, setRound] = useState(0);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const menu = menus[tab];
  const changed = { header: !same(menus.header, live.header.menu), footer: !same(menus.footer, live.footer.menu) };
  useUnsaved(changed.header || changed.footer);

  const change = (part) => { setMenus((now) => ({ ...now, [tab]: { ...now[tab], ...part } })); setState(null); };
  const open = (value) => { setMenus((now) => ({ ...now, [tab]: withKeys(linkToPages(value, pages)) })); setRound(round + 1); setState(null); };

  async function publish() {
    setBusy(true);
    const sent = plain(menu);
    const result = await attempt(publishMenu({ location: tab, menu: sent, base: live[tab].base }));
    if (result.ok) setLive((now) => ({ ...now, [tab]: { ...now[tab], menu: sent, base: result.base } }));
    setState(result);
    setBusy(false);
  }

  const shown = resolveMenus(menus, pages.filter((page) => page.live));
  // The preview behaves like the website, but its links lead nowhere.
  const stay = (event) => { if (event.target.closest("a")) event.preventDefault(); };
  return (
    <div className="min-h-full">
      <StudioBar title="Menus" dirty={changed[tab]} busy={busy} onPublish={publish} state={state}>
        <button type="button" className={quietButton} disabled={!changed[tab]} onClick={() => open(live[tab].menu)}>Undo changes</button>
      </StudioBar>
      <section aria-label="Preview" onClickCapture={stay} className={`relative border-b border-slate-300 bg-slate-200 ${tab === "header" ? "z-10 pb-6" : ""}`}>
        <h2 className="px-4 py-2 text-sm font-semibold">Preview</h2>
        {tab === "header" ? <SiteHeader menu={shown} look={look.header} /> : <SiteFooter menu={shown} settings={settings} look={look.footer} />}
      </section>
      <div className="mx-auto max-w-4xl space-y-8 p-4 pb-16 md:p-8">
        <div role="group" aria-label="Which menu" className="flex gap-2">
          {Object.entries(TABS).map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); setState(null); }} className={quietButton}>{label}{changed[key] && " (changed)"}</button>)}
        </div>
        <section key={`${tab}-${round}`} className="space-y-4">
          <h2 className="text-xl font-bold">{tab === "header" ? "Links in the main menu" : "Columns in the footer"}</h2>
          <p>Links to pages that are not live stay hidden until those pages are published.</p>
          <ul className="divide-y divide-slate-300 border-y border-slate-300"><Entries listName={tab === "header" ? "List name" : "Column name"} items={menu.items} pages={pages} onChange={(items) => change({ items })} /></ul>
          <div className="flex flex-wrap gap-2">
            {tab === "header" && <button type="button" className={quietButton} onClick={() => change({ items: [...menu.items, newLink()] })}>Add a link</button>}
            <button type="button" className={quietButton} onClick={() => change({ items: [...menu.items, { key: crypto.randomUUID(), label: "", items: [newLink()] }] })}>{tab === "header" ? "Add a list of links" : "Add a column"}</button>
          </div>
          {tab === "header" && (
            <div className="space-y-3 pt-4">
              <h2 className="text-xl font-bold">Button</h2>
              <p>The button is always in view, also on phones. A menu link to the same page is left out.</p>
              {menu.button ? (
                <div className="flex flex-wrap items-start gap-2">
                  <LinkFields item={menu.button} pages={pages} onChange={(button) => change({ button })} />
                  <button type="button" className={`${small} text-red-800`} onClick={() => change({ button: null })}>Remove the button</button>
                </div>
              ) : <button type="button" className={quietButton} onClick={() => { const { label, page, href } = newLink(); change({ button: { label, page, href } }); }}>Add a button</button>}
              <label className="flex min-h-11 items-center gap-3">
                <input suppressHydrationWarning type="checkbox" checked={menu.donateFirst} onChange={(e) => change({ donateFirst: e.target.checked })} className="h-5 w-5 accent-blue-800" />
                Show a Donate button instead, as soon as the Donate page is live
              </label>
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Published before</h2>
          <HistoryList history={work[tab].history} onOpen={open} />
          <button type="button" className={`${quietButton} mt-4`} onClick={() => open(DEFAULT_MENUS[tab])}>Open the starting menu</button>
        </section>
      </div>
    </div>
  );
}
