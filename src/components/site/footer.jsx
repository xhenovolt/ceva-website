import Link from "next/link";
import { CookieChoices } from "./visits";
import { Contact, contactsOf, socialsOf } from "./contact";

export function SiteFooter({ menu, settings, look }) {
  const socials = socialsOf(settings);
  return (
    <footer className="s-footer" data-look={look}>
      <div className="s-footer-inner">
        <div className="s-footer-about">
          {/* eslint-disable-next-line @next/next/no-img-element -- a 6 KB file that needs no resizing */}
          <img src="/emblem.webp" alt="" width="72" height="72" loading="lazy" />
          <p className="s-footer-name">CEVA Community Development Organization</p>
          <p>United to prosper</p>
          {socials.length > 0 && <p className="s-social">{socials.map(([name, href]) => <a key={name} href={href}>{name}</a>)}</p>}
        </div>
        {menu.footer.map((column, i) => (
          <nav key={i} aria-label={column.label}>
            <h2>{column.label}</h2>
            <ul>{column.items.map((item, n) => <li key={n}><Link href={item.href}>{item.label}</Link></li>)}</ul>
          </nav>
        ))}
        <div>
          <h2>Contact</h2>
          <ul className="s-contact">
            {contactsOf(settings).map((item) => <li key={item.text}><Contact {...item} /></li>)}
          </ul>
        </div>
      </div>
      <p className="s-footer-end">© CEVA Community Development Organization{settings.registrationNumber && `. Registration number ${settings.registrationNumber}`} <CookieChoices /></p>
    </footer>
  );
}
