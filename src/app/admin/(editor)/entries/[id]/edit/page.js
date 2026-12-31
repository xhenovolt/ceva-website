import "@/components/blocks/blocks.css";
import { notFound } from "next/navigation";
import { EntryStudio } from "@/components/admin/entry-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { isCollection } from "@/lib/collections";
import { getTheme } from "@/lib/design";
import { parseEntry } from "@/lib/entries";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Edit entry" };
export const instant = false;

export default async function EditEntry({ params }) {
  const staff = await requirePageStaff("content.draft");
  const { id } = await params;
  const [entry, theme] = await Promise.all([prisma.entry.findFirst({ where: { id, deletedAt: null } }), getTheme()]);
  if (!entry || !isCollection(entry.type)) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <EntryStudio entry={{ id, type: entry.type, title: entry.title, base: entry.updatedAt.toISOString(), data: parseEntry(entry.type, entry.data) }} mayPublish={can(staff.role, "content.publish")} />
    </>
  );
}
