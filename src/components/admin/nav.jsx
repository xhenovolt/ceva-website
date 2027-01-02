"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACCENT_COOKIE, ACCENTS, ADMIN_MODES, MODE_COOKIE, SLIM_COOKIE } from "@/lib/admin/look";
import { authClient } from "@/lib/auth/client";
import { Icon } from "./icons";
import { Search } from "./search";

const remember = (name, value) => { document.cookie = `${name}=${value}; path=/admin; max-age=31536000; samesite=lax`; };
const ICONS = { light: "sun", dark: "moon", system: "system" };
const square = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-dim hover:bg-soft hover:text-ink";

/** Changes how the admin area looks at once, and remembers it on this device. */
function useLook(initial, cookie, attribute) {
  const [value, setValue] = useState(initial);
  return [value, (next) => { setValue(next); remember(cookie, next); document.querySelector(".adm")?.setAttribute(attribute, next); }];
}

/** Light, dark, or the same as the device. */
function ModeSwitch({ initial }) {
  const [mode, choose] = useLook(initial, MODE_COOKIE, "data-mode");
  return (
    <span role="group" aria-label="Light or dark" className="flex rounded-full bg-soft p-1">
      {Object.entries(ADMIN_MODES).map(([key, words]) => (
        <button key={key} type="button" title={words} aria-label={words} aria-pressed={mode === key} onClick={() => choose(key)} className="grid h-10 grow cursor-pointer place-items-center rounded-full px-4 text-dim hover:text-ink aria-pressed:bg-panel aria-pressed:text-brand aria-pressed:shadow-sm">
          <Icon name={ICONS[key]} />
        </button>
      ))}
    </span>
  );
}

function AccentSwitch({ initial }) {
  const [accent, choose] = useLook(initial, ACCENT_COOKIE, "data-accent");
  return (
    <span role="group" aria-label="Your colour" className="flex gap-3">
      {Object.entries(ACCENTS).map(([key, [words, colour]]) => <button key={key} type="button" title={words} aria-label={words} aria-pressed={accent === key} onClick={() => choose(key)} className="adm-swatch" style={{ background: colour }} />)}
    </span>
  );
}

/** A button that opens a small panel. Escape, a click elsewhere or a choice closes it. */
function Pop({ label, button, className, children }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (event) => { if (!box.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === "Escape") { setOpen(false); box.current?.querySelector("button").focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={box} className="adm-pop" onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button suppressHydrationWarning type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className={className}>{button}</button>
      {open && <div onClick={(event) => { if (event.target.closest("a")) setOpen(false); }}>{children}</div>}
    </div>
  );
}

/** Turns while the screen behind a menu link is on its way. */
function Waiting() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" data-on={pending} className="adm-wait" />;
}

/** The frame around every admin screen: the menu at the side and the bar at the top. */
export function AdminFrame({ groups, make, find, name, roleLabel, mode, accent, slim: startSlim, children }) {
  const pathname = usePathname();
  const kind = useSearchParams().get("type") ?? "news";
  const [open, setOpen] = useState(false);
  const [slim, setSlim] = useState(startSlim);
  const menuButton = useRef(null);
  const closeButton = useRef(null);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const escape = (event) => { if (event.key === "Escape") { setOpen(false); menuButton.current?.focus(); } };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);

  async function signOut() {
    try { await authClient.signOut(); } finally { window.location.assign("/admin/login"); }
  }
  const links = groups.flatMap((group) => group.links);
  const kinds = links.map((link) => link.href.split("?type=")[1]).filter(Boolean);
  function isHere(href) {
    const [path, type] = href.split("?type=");
    // The last of these entries stands for every kind that has none of its own.
    if (type) return pathname === path && (kinds.includes(kind) ? kind : kinds.at(-1)) === type;
    return pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  }
  const initials = name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase();
  const light = "grid size-11 cursor-pointer place-items-center rounded-full hover:bg-white/15";

  return (
    <div className="adm-frame" data-slim={slim}>
      <a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:font-semibold focus:text-panel">Skip to the page</a>
      {open && <div aria-hidden="true" className="fixed inset-0 z-[85] bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <nav aria-label="Admin" className="adm-side" id="admin-menu" data-open={open}>
        <div className="flex min-h-18 items-center gap-3 px-4">
          <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-3 text-lg font-extrabold">
            {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing */}
            <img src="/emblem.webp" alt="" width="44" height="44" className="rounded-full bg-white" /><span className="adm-word">CEVA admin</span>
          </Link>
          <button ref={closeButton} type="button" aria-label="Close the menu" onClick={() => { setOpen(false); menuButton.current?.focus(); }} className={`${light} ml-auto lg:hidden`}><Icon name="close" /></button>
        </div>
        <div className="px-3 pb-6">
          {groups.map((group) => (
            <section key={group.title}>
              <h2>{group.title}</h2>
              <ul className="space-y-0.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} title={slim ? link.label : undefined} onClick={() => setOpen(false)} aria-current={isHere(link.href) ? "page" : undefined}>
                      <Icon name={link.icon} /><span className="adm-word">{link.label}</span>
                      {link.count > 0 && <span className="adm-count">{link.count > 99 ? "99+" : link.count}<span className="sr-only"> new</span></span>}
                      <Waiting />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </nav>
      <div className="min-w-0">
        <header className="adm-top">
          <button ref={menuButton} suppressHydrationWarning type="button" aria-label="Open the menu" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(true)} className={`${square} lg:hidden`}><Icon name="menus" /></button>
          <button suppressHydrationWarning type="button" aria-label="Show only icons in the menu" aria-pressed={slim} onClick={() => { setSlim(!slim); remember(SLIM_COOKIE, !slim); }} className={`${square} max-lg:hidden`}><Icon name="side" /></button>
          <Search screens={links} make={make} find={find} />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {make.length > 0 && (
              <Pop label="Add new" button={<><Icon name="plus" /><span className="max-md:hidden">Add new</span></>} className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand font-bold text-on-brand hover:bg-brand-strong md:px-5">
                <ul>{make.map((m) => <li key={m.label}><Link href={m.href}><span className="adm-tile"><Icon name={m.icon} /></span>{m.label}</Link></li>)}</ul>
              </Pop>
            )}
            <a href="/" target="_blank" rel="noreferrer" aria-label="View website" title="View website" className={square}><Icon name="open" /></a>
            <Pop button={<>{initials}<span className="sr-only"> {name}: your colours and signing out</span></>} className="grid size-11 cursor-pointer place-items-center rounded-full bg-brand-soft font-bold text-brand hover:bg-brand hover:text-on-brand">
              <div className="space-y-4 p-3">
                <p className="leading-tight"><span className="block text-lg font-bold wrap-anywhere">{name}</span><span className="text-dim">{roleLabel}</span></p>
                <div><p className="mb-2 font-semibold">Your colour</p><AccentSwitch initial={accent} /></div>
                <div><p className="mb-2 font-semibold">Light or dark</p><ModeSwitch initial={mode} /></div>
              </div>
              <ul className="border-t border-line pt-1"><li><button type="button" onClick={signOut}><Icon name="out" />Sign out</button></li></ul>
            </Pop>
          </div>
        </header>
        <main id="admin-content" tabIndex={-1} className="adm-page">{children}</main>
      </div>
    </div>
  );
}
