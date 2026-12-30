import Link from "next/link";
import { ActionForm, Field } from "@/components/admin/fields";
import { requirePageStaff } from "@/lib/admin/page";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createPage, untrashPage } from "./actions";

export const metadata = { title: "Pages" };
export const instant = false;

function State({ page }) {
  if (isLive(page)) return <span className="text-green-800">{hasChanges(page) ? "Live, with changes not published yet" : "Live"}</span>;
  if (page.status === "SCHEDULED") return <span className="text-blue-900">Scheduled</span>;
  return <span className="text-amber-900">Draft</span>;
}

export default async function PagesPage({ searchParams }) {
  const staff = await requirePageStaff();
  const trash = (await searchParams).view === "trash";
  const pages = await prisma.page.findMany({ where: { deletedAt: trash ? { not: null } : null }, orderBy: { path: "asc" } });
  const mayEdit = can(staff.role, "content.draft");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-bold">{trash ? "Pages in the trash" : "Pages"}</h1>
        <Link href={trash ? "/admin/pages" : "/admin/pages?view=trash"} className="text-blue-800 underline">{trash ? "Back to pages" : "Trash"}</Link>
      </div>
      {!pages.length && <p>{trash ? "The trash is empty." : "No pages yet. Add the first one below."}</p>}
      <ul className="divide-y divide-slate-300 border-y border-slate-300">
        {pages.map((page) => (
          <li key={page.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
            <div className="min-w-0">
              <p className="font-semibold">{page.title}</p>
              <p className="break-all text-sm text-slate-600">{page.path}</p>
              <p className="text-sm"><State page={page} /></p>
              {page.note && <p className="text-sm text-amber-900">{page.note}</p>}
            </div>
            {trash ? can(staff.role, "content.delete") && (
              <ActionForm action={untrashPage} submit="Restore" className="space-y-2"><input type="hidden" name="id" value={page.id} /></ActionForm>
            ) : (
              <div className="flex flex-wrap gap-x-5">
                {mayEdit && <Link href={`/admin/pages/${page.id}/edit`} className="py-2 font-semibold text-blue-800 underline">Edit<span className="sr-only"> {page.title}</span></Link>}
                <Link href={`/admin/pages/${page.id}/preview`} className="py-2 text-blue-800 underline">Preview<span className="sr-only"> {page.title}</span></Link>
                <Link href={`/admin/pages/${page.id}`} className="py-2 text-blue-800 underline">Settings and history<span className="sr-only"> of {page.title}</span></Link>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!trash && mayEdit && (
        <section className="max-w-lg">
          <h2 className="mb-3 text-xl font-bold">Add a page</h2>
          <ActionForm action={createPage} submit="Create and open">
            <Field label="Page name" name="title" required maxLength={120} />
            <Field label="Address" help="The part after the website name, for example about/our-team" name="path" required maxLength={200} />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
