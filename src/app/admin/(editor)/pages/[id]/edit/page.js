import { notFound } from "next/navigation";
import { PageEditor } from "@/components/admin/page-editor";
import { requirePageStaff } from "@/lib/admin/page";
import { parsePage } from "@/lib/blocks/data";
import { getTheme } from "@/lib/design";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getSectionsForEditor } from "@/lib/sections";

export const metadata = { title: "Edit page" };
export const instant = false;

export default async function EditPage({ params }) {
  const staff = await requirePageStaff("content.draft");
  const { id } = await params;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: (await getTheme()).css }} />
      <PageEditor
        page={{ id, title: page.title, path: page.path, base: page.updatedAt.toISOString(), data: parsePage(page.draft) }}
        shared={await getSectionsForEditor()}
        mayPublish={can(staff.role, "content.publish")}
      />
    </>
  );
}
