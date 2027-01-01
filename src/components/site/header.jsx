"use client";

import Link from "next/link";
import { mediaUrl } from "@/lib/media/rules";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 12 8" width="12" height="8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m1 1.5 5 5 5-5" /></svg>
);

/** The same links make the bar on wide screens and the panel on small ones. */
export function SiteHeader({ menu, look, brand }) {
  const pathname = usePathname();
  const header = useRef(null);
  const menuButton = useRef(null);
  const [panel, setPanel] = useState(false);
  const [open, setOpen] = useState(null);

  function close() {
    setPanel(false);
    setOpen(null);
  }

  useEffect(() => {
    if (!panel && open === null) return;
    function onKey(event) {
      if (event.key !== "Escape") return;
      // Close one level at a time, and put the keyboard back where it was.
      if (open !== null) {
        header.current.querySelector('.s-toggle[aria-expanded="true"]')?.focus();
        setOpen(null);
      } else {
        menuButton.current?.focus();
        setPanel(false);
      }
    }
    const onPress = (event) => { if (!header.current.contains(event.target)) close(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [panel, open]);

  const current = (href) => (pathname === href ? "page" : undefined);
  const { links, button } = menu;

  return (
    <header ref={header} className="s-header" data-look={look} data-panel={panel || undefined} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <div className="s-bar">
        <Link href="/" className="s-brand" onClick={close} aria-label="CEVA Community Development Organization, home">
          {brand?.logo
            // eslint-disable-next-line @next/next/no-img-element -- our media route has already resized it
            ? <img src={mediaUrl(brand.logo.id, { w: 640, v: brand.logo.v })} alt="" width={brand.logo.width} height={brand.logo.height} className="s-logo" />
            // eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing
            : <img src="/emblem.webp" alt="" width="52" height="52" />}
          {(!brand?.logo || brand.showName) && <span><strong>CEVA</strong>{" "}<span>Community Development Organization</span></span>}
        </Link>
        <nav id="site-menu" aria-label="Main" className="s-nav">
          <ul>
            {links.map((link, i) => {
              if (!link.items) {
                return <li key={i}><Link href={link.href} aria-current={current(link.href)} onClick={close} className="s-link">{link.label}</Link></li>;
              }
              const inside = link.items.some((item) => item.href === pathname);
              return (
                <li key={i} className="s-group">
                  <button suppressHydrationWarning type="button" className="s-link s-toggle" data-inside={inside || undefined} aria-expanded={open === i} aria-controls={`site-menu-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                    {link.label}<Chevron />
                  </button>
                  <ul id={`site-menu-${i}`} hidden={open !== i} className="s-sub">
                    {link.items.map((item, n) => (
                      <li key={n}><Link href={item.href} aria-current={current(item.href)} onClick={close}>{item.label}</Link></li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </nav>
        {button && <Link href={button.href} aria-current={current(button.href)} onClick={close} className={`s-button s-button-${button.tone}`}>{button.label}</Link>}
        <button suppressHydrationWarning ref={menuButton} type="button" className="s-menu" aria-expanded={panel} aria-controls="site-menu" onClick={() => (panel ? close() : setPanel(true))}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round"><path d={panel ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
          <span>{panel ? "Close" : "Menu"}</span>
        </button>
      </div>
    </header>
  );
}
