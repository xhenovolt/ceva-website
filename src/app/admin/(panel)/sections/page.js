import Link from "next/link";
import { ActionForm, Field } from "@/components/admin/fields";
import { requirePageStaff } from "@/lib/admin/page";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sectionHasChanges } from "@/lib/sections";
import { createSection, untrashSection } from "./actions";

export const metadata = { title: "Shared sections" };
export const instant = false;

export default async function SectionsPage({ searchParams }) {
  const staff = await requirePageStaff();
  const trash = (await searchParams).view === "trash";
  const sections = await prisma.section.findMany({ where: { deletedAt: trash ? { not: null } : null }, orderBy: { name: "asc" } });
  const mayEdit = can(staff.role, "content.draft");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-bold">{trash ? "Shared sections in the trash" : "Shared sections"}</h1>
        <Link href={trash ? "/admin/sections" : "/admin/sections?view=trash"} className="text-blue-800 underline">{trash ? "Back to shared sections" : "Trash"}</Link>
      </div>
      {!trash && <p>Write something once and show it on many pages. When you publish a change here, it changes everywhere.</p>}
      {!sections.length && <p>{trash ? "The trash is empty." : "No shared sections yet."}</p>}
      <ul className="divide-y divide-slate-300 border-y border-slate-300 empty:hidden">
        {sections.map((section) => (
          <li key={section.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
            <div>
              <p className="font-semibold">{section.name}</p>
              {!trash && <p className="text-sm">{!section.published ? "Draft" : sectionHasChanges(section) ? "Published, with changes not published yet" : "Published"}</p>}
            </div>
            {trash ? can(staff.role, "content.delete") && (
              <ActionForm action={untrashSection} submit="Restore" className="space-y-2"><input type="hidden" name="id" value={section.id} /></ActionForm>
            ) : (
              <div className="flex flex-wrap gap-x-5">
                {mayEdit && <Link href={`/admin/sections/${section.id}/edit`} className="py-2 font-semibold text-blue-800 underline">Edit<span className="sr-only"> {section.name}</span></Link>}
                <Link href={`/admin/sections/${section.id}`} className="py-2 text-blue-800 underline">Settings and history<span className="sr-only"> of {section.name}</span></Link>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!trash && mayEdit && (
        <section className="max-w-lg">
          <h2 className="mb-3 text-xl font-bold">Add a shared section</h2>
          <ActionForm action={createSection} submit="Create and open">
            <Field label="Name" help="Only staff see this. For example: Donate appeal" name="name" required maxLength={120} />
          </ActionForm>
          <p className="mt-4 text-sm text-slate-600">To show it, open a page, add the block called Shared section, and choose it from the list.</p>
        </section>
      )}
    </div>
  );
}
