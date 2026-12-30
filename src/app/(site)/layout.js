import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { getSiteFrame, getThemeCss } from "@/lib/pages";

export default async function SiteLayout({ children }) {
  const [{ menu, settings }, themeCss] = await Promise.all([getSiteFrame(), getThemeCss()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      <a href="#content" className="s-skip">Skip to the page</a>
      <SiteHeader menu={menu} />
      <div id="content" tabIndex={-1} className="s-content">{children}</div>
      <SiteFooter menu={menu} settings={settings} />
    </>
  );
}
