import { notFound } from "next/navigation";
import { PictureStudio } from "@/components/admin/picture-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { mediaIds, parsePage } from "@/lib/blocks/data";
import { getTheme } from "@/lib/design";
import { toChoice } from "@/lib/media/rules";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getEditorParts } from "@/lib/sections";

export const metadata = { title: "Pictures on a page" };
export const instant = false;

export default async function PagePictures({ params }) {
  const staff = await requirePageStaff("content.draft");
  const { id } = await params;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) notFound();
  const data = parsePage(page.draft);
  const files = await prisma.media.findMany({ where: { id: { in: mediaIds(data.content) }, deletedAt: null } });
  const [shared, theme] = await Promise.all([getEditorParts(), getTheme()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <PictureStudio shared={shared} page={{ id, title: page.title, base: page.updatedAt.toISOString(), data }} files={files.map(toChoice)} mayPublish={can(staff.role, "content.publish")} />
    </>
  );
}
