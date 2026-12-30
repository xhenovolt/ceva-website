import { notFound } from "next/navigation";
import { PageEditor } from "@/components/admin/page-editor";
import { requirePageStaff } from "@/lib/admin/page";
import { parseSection } from "@/lib/blocks/data";
import { getTheme } from "@/lib/design";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getEditorParts } from "@/lib/sections";

export const metadata = { title: "Edit shared section" };
export const instant = false;

export default async function EditSection({ params }) {
  const staff = await requirePageStaff("content.draft");
  const { id } = await params;
  const section = await prisma.section.findFirst({ where: { id, deletedAt: null } });
  if (!section) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: (await getTheme()).css }} />
      <PageEditor
        kind="section"
        page={{ id, title: section.name, path: "Shared section", base: section.updatedAt.toISOString(), data: parseSection(section.draft) }}
        shared={await getEditorParts()}
        mayPublish={can(staff.role, "content.publish")}
      />
    </>
  );
}
