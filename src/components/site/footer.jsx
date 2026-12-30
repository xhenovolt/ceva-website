import Link from "next/link";

export function SiteFooter({ menu, settings, look }) {
  const email = settings.email || "info@cevacdo.org";
  return (
    <footer className="s-footer" data-look={look}>
      <div className="s-footer-inner">
        <div>
          <p className="s-footer-name">CEVA Community Development Organization</p>
          <p>United to prosper</p>
        </div>
        {menu.footer.map((column, i) => (
          <nav key={i} aria-label={column.label}>
            <h2>{column.label}</h2>
            <ul>{column.items.map((item, n) => <li key={n}><Link href={item.href}>{item.label}</Link></li>)}</ul>
          </nav>
        ))}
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
