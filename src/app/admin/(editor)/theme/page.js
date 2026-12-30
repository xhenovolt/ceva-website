import { ThemeStudio } from "@/components/admin/theme-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { getMenuWork, getThemeWork } from "@/lib/design";

export const metadata = { title: "Theme" };
export const instant = false;

export default async function ThemePage() {
  await requirePageStaff("theme.manage");
  const [work, { pages }] = await Promise.all([getThemeWork(), getMenuWork()]);
  return <ThemeStudio work={work} pages={pages.filter((page) => page.live)} />;
}
