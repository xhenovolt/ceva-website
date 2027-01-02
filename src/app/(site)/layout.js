import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { Announcement, Campaign } from "@/components/site/announcement";
import { ContactStrip } from "@/components/site/contact";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { CookieNotice, CountVisit } from "@/components/site/visits";
import { NOTICE } from "@/lib/visits/choice";
import { getAnnouncement, getBrand, getSiteFrame, getTheme } from "@/lib/design";

export async function generateMetadata() {
  const { iconHref } = await getBrand();
  return iconHref ? { icons: { icon: iconHref } } : {};
}

export default async function SiteLayout({ children }) {
  const [{ menu, settings, privacy, donate }, theme, brand, announcement] = await Promise.all([getSiteFrame(), getTheme(), getBrand(), getAnnouncement()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <a href="#content" className="s-skip">Skip to the page</a>
      {announcement && announcement.where !== "popup" && <Announcement {...announcement} />}
      <ContactStrip settings={settings} />
      <SiteHeader menu={menu} look={theme.header} brand={brand} />
      <div id="content" tabIndex={-1} className="s-content">{children}</div>
      <SiteFooter menu={menu} settings={settings} look={theme.footer} />
      <CookieNotice text={settings.cookieNotice || NOTICE} privacy={privacy} />
      <CountVisit />
      {announcement && announcement.where !== "bar" && <Campaign {...announcement} donate={donate} />}
    </>
  );
}
