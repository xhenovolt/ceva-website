import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { MenuStudio } from "@/components/admin/menu-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { getMenuWork, getSiteFrame, getTheme } from "@/lib/design";

export const metadata = { title: "Menus" };
export const instant = false;

export default async function MenusPage() {
  await requirePageStaff("menu.manage");
  const [work, { settings }, theme] = await Promise.all([getMenuWork(), getSiteFrame(), getTheme()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <MenuStudio work={work} settings={settings} look={{ header: theme.header, footer: theme.footer }} />
    </>
  );
}
