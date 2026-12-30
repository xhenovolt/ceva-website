import Link from "next/link";

export function SiteFooter({ menu, settings }) {
  const email = settings.email || "info@cevacdo.org";
  const work = menu.links.find((link) => link.href === "/what-we-do");
  const links = [...menu.links, menu.button].filter(Boolean);
  return (
    <footer className="s-footer">
      <div className="s-footer-inner">
        <div>
          <p className="s-footer-name">CEVA Community Development Organization</p>
          <p>United to prosper</p>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <ul>{links.map((link) => <li key={link.href}><Link href={link.href}>{link.label}</Link></li>)}</ul>
        </nav>
        {work?.items.length > 0 && (
          <nav aria-label="Our work">
            <h2>Our work</h2>
            <ul>{work.items.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul>
          </nav>
        )}
        <div>
          <h2>Contact</h2>
          <ul>
            <li><a href={`mailto:${email}`}>{email}</a></li>
            {settings.phone && <li><a href={`tel:${settings.phone.replace(/ /g, "")}`}>{settings.phone}</a></li>}
            {settings.whatsapp && <li><a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}>WhatsApp</a></li>}
            <li>{settings.address || "Iganga District, Uganda"}</li>
            {settings.poBox && <li>{settings.poBox}</li>}
            {settings.officeHours && <li>{settings.officeHours}</li>}
            {settings.facebook && <li><a href={settings.facebook}>Facebook</a></li>}
            {settings.youtube && <li><a href={settings.youtube}>YouTube</a></li>}
          </ul>
        </div>
      </div>
      <p className="s-footer-end">© CEVA Community Development Organization{settings.registrationNumber && `. Registration number ${settings.registrationNumber}`}</p>
    </footer>
  );
}
