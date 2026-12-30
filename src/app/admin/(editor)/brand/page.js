import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { BrandStudio } from "@/components/admin/brand-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { getBrandWork, getSiteFrame, getTheme } from "@/lib/design";

export const metadata = { title: "Logo and icon" };
export const instant = false;

export default async function BrandPage() {
  await requirePageStaff("theme.manage");
  const [work, { menu }, theme] = await Promise.all([getBrandWork(), getSiteFrame(), getTheme()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <BrandStudio work={work} menu={menu} look={theme.header} />
    </>
  );
}
