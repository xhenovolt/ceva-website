"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ADMIN_MODES, MODE_COOKIE, SLIM_COOKIE } from "@/lib/admin/look";
import { authClient } from "@/lib/auth/client";
import { Icon } from "./icons";

const remember = (name, value) => { document.cookie = `${name}=${value}; path=/admin; max-age=31536000; samesite=lax`; };
const ICONS = { light: "sun", dark: "moon", system: "system" };
const square = "grid size-11 cursor-pointer place-items-center rounded-lg text-dim hover:bg-soft hover:text-ink";

/** Light, dark, or the same as the device. Each person chooses their own. */
export function ModeSwitch({ initial }) {
  const [mode, setMode] = useState(initial);
  function choose(next) {
    setMode(next);
    remember(MODE_COOKIE, next);
    document.querySelector(".adm")?.setAttribute("data-mode", next);
  }
  return (
    <span role="group" aria-label="Colours of the admin area" className="flex rounded-lg bg-soft p-0.5">
      {Object.entries(ADMIN_MODES).map(([key, words]) => (
        <button key={key} suppressHydrationWarning type="button" title={words} aria-label={words} aria-pressed={mode === key} onClick={() => choose(key)} className="grid size-10 cursor-pointer place-items-center rounded-md text-dim hover:text-ink aria-pressed:bg-panel aria-pressed:text-brand aria-pressed:shadow-sm">
          <Icon name={ICONS[key]} />
        </button>
      ))}
    </span>
  );
}

/** The frame around every admin screen: the menu at the side and the bar at the top. */
export function AdminFrame({ groups, name, roleLabel, mode, slim: startSlim, children }) {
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
  const kinds = groups.flatMap((group) => group.links).map((link) => link.href.split("?type=")[1]).filter(Boolean);
  function isHere(href) {
    const [path, type] = href.split("?type=");
    // The last of these entries stands for every kind that has none of its own.
    if (type) return pathname === path && (kinds.includes(kind) ? kind : kinds.at(-1)) === type;
    return pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
  }
  const initials = name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="adm-frame" data-slim={slim}>
      <a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:font-semibold focus:text-panel">Skip to the page</a>
      {open && <div aria-hidden="true" className="fixed inset-0 z-[85] bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="adm-side" id="admin-menu" data-open={open}>
        <div className="flex min-h-18 items-center gap-3 px-4">
          <Link href="/admin" className="flex items-center gap-3 text-lg font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing */}
            <img src="/emblem.webp" alt="" width="40" height="40" /><span className="adm-word">CEVA admin</span>
          </Link>
          <button ref={closeButton} type="button" aria-label="Close the menu" onClick={() => { setOpen(false); menuButton.current?.focus(); }} className={`${square} ml-auto lg:hidden`}><Icon name="close" /></button>
        </div>
        <nav aria-label="Admin" className="px-3 pb-6">
          {groups.map((group) => (
            <section key={group.title}>
              <h2>{group.title}</h2>
              <ul className="space-y-0.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} title={slim ? link.label : undefined} onClick={() => setOpen(false)} aria-current={isHere(link.href) ? "page" : undefined}>
                      <Icon name={link.icon} /><span className="adm-word">{link.label}</span>
                      {link.count > 0 && <span className="adm-count">{link.count > 99 ? "99+" : link.count}<span className="sr-only"> new</span></span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
      </div>
      <div className="min-w-0">
        <div className="sticky top-0 z-[60] flex min-h-18 items-center gap-2 border-b border-line bg-panel px-3 md:px-6">
          <button ref={menuButton} suppressHydrationWarning type="button" aria-label="Open the menu" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(true)} className={`${square} lg:hidden`}><Icon name="menus" /></button>
          <button suppressHydrationWarning type="button" aria-label="Show only icons in the menu" aria-pressed={slim} onClick={() => { setSlim(!slim); remember(SLIM_COOKIE, !slim); }} className={`${square} hidden lg:grid`}><Icon name="side" /></button>
          <a href="/" target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost mr-auto"><Icon name="open" /><span className="max-sm:sr-only">View website</span></a>
          <ModeSwitch initial={mode} />
          <span aria-hidden="true" className="ml-2 hidden size-10 place-items-center rounded-full bg-brand-soft font-bold text-brand sm:grid">{initials}</span>
          <span className="hidden leading-tight md:block"><span className="block font-semibold">{name}</span><span className="text-sm text-dim">{roleLabel}</span></span>
          <button suppressHydrationWarning type="button" aria-label="Sign out" title="Sign out" onClick={signOut} className={square}><Icon name="out" /></button>
        </div>
        <main id="admin-content" tabIndex={-1} className="mx-auto w-full max-w-6xl p-4 outline-none md:p-8">{children}</main>
      </div>
    </div>
  );
}
