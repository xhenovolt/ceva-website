import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { getSiteFrame, getTheme } from "@/lib/design";

export default async function SiteLayout({ children }) {
  const [{ menu, settings }, theme] = await Promise.all([getSiteFrame(), getTheme()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <a href="#content" className="s-skip">Skip to the page</a>
      <SiteHeader menu={menu} look={theme.header} />
      <div id="content" tabIndex={-1} className="s-content">{children}</div>
      <SiteFooter menu={menu} settings={settings} look={theme.footer} />
    </>
  );
}
