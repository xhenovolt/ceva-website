import { Icon } from "@/components/blocks/icons";

/** Ways to reach CEVA, only from what is filled in under Site settings. */
export function contactsOf(settings) {
  const email = settings.email || "info@cevacdo.org";
  return [
    { icon: "mail", text: email, href: `mailto:${email}` },
    settings.phone && { icon: "phone", text: settings.phone, href: `tel:${settings.phone.replace(/ /g, "")}` },
    settings.whatsapp && { icon: "chat", text: "WhatsApp", href: `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` },
    { icon: "place", text: settings.address || "Iganga District, Uganda" },
    settings.poBox && { icon: "mail", text: settings.poBox },
    settings.officeHours && { icon: "clock", text: settings.officeHours },
  ].filter(Boolean);
}

export const socialsOf = (settings) => [["Facebook", settings.facebook], ["YouTube", settings.youtube]].filter(([, href]) => href);

export const Contact = ({ icon, text, href }) => <><Icon name={icon} size={18} />{href ? <a href={href}>{text}</a> : <span>{text}</span>}</>;

/** The slim strip above the menu on wide screens. Phones have the same details in the footer. */
export function ContactStrip({ settings }) {
  const socials = socialsOf(settings);
  return (
    <aside aria-label="Contact details" className="s-top">
      <ul>
        {contactsOf(settings).slice(0, 4).map((item) => <li key={item.text}><Contact {...item} /></li>)}
        {socials.map(([name, href], i) => <li key={name} className={i ? undefined : "s-top-end"}><a href={href}>{name}</a></li>)}
      </ul>
    </aside>
  );
}
