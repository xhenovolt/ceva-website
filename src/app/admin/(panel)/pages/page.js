import Link from "next/link";
import { ActionForm, Field } from "@/components/admin/fields";
import { Reminder } from "@/components/admin/reminder";
import { PageHead, StateBadge } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { BUILT_IN, listTemplates } from "@/lib/templates";
import { createPage, deleteTemplate, untrashPage } from "./actions";

export const metadata = { title: "Pages" };
export const instant = false;

const State = ({ page }) => <StateBadge live={isLive(page)} changed={hasChanges(page)} scheduled={page.status === "SCHEDULED" && "Scheduled"} />;

export default async function PagesPage({ searchParams }) {
  const staff = await requirePageStaff();
  const trash = (await searchParams).view === "trash";
  const pages = await prisma.page.findMany({ where: { deletedAt: trash ? { not: null } : null }, orderBy: { path: "asc" } });
  const templates = trash ? [] : await listTemplates();
  const mayEdit = can(staff.role, "content.draft");

  return (
    <div className="space-y-6">
      <PageHead title={trash ? "Pages in the trash" : "Pages"} actions={<>{!trash && mayEdit && <a href="#add" className="adm-btn adm-btn-soft">Add a page</a>}<Link href={trash ? "/admin/pages" : "/admin/pages?view=trash"} className="adm-btn adm-btn-ghost">{trash ? "Back to pages" : "Trash"}</Link></>} />
      {!pages.length && <p>{trash ? "The trash is empty." : "No pages yet. Add the first one below."}</p>}
      <ul className="adm-list">
        {pages.map((page) => (
          <li key={page.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="font-semibold">{page.title}</span><State page={page} /></p>
              <p className="break-all text-sm text-dim">{page.path}</p>
              {page.note && <Reminder kind="page" id={page.id} text={page.note} mayClear={mayEdit} />}
            </div>
            {trash ? can(staff.role, "content.delete") && (
              <ActionForm action={untrashPage} submit="Restore" className="space-y-2"><input type="hidden" name="id" value={page.id} /></ActionForm>
            ) : (
              <div className="flex flex-wrap gap-1">
                {mayEdit && <Link href={`/admin/pages/${page.id}/edit`} className="adm-btn adm-btn-soft">Edit<span className="sr-only"> {page.title}</span></Link>}
                {mayEdit && <Link href={`/admin/pictures/${page.id}`} className="adm-btn adm-btn-soft">Pictures<span className="sr-only"> of {page.title}</span></Link>}
                <Link href={`/admin/pages/${page.id}/preview`} className="adm-btn adm-btn-ghost">Preview<span className="sr-only"> {page.title}</span></Link>
                <Link href={`/admin/pages/${page.id}`} className="adm-btn adm-btn-ghost">Settings and history<span className="sr-only"> of {page.title}</span></Link>
              </div>
            )}
          </li>
        ))}
      </ul>
      {!trash && mayEdit && (
        <section id="add" className="adm-card max-w-3xl scroll-mt-24">
          <h2 className="mb-3 text-xl font-bold">Add a page</h2>
          <ActionForm action={createPage} submit="Create and open">
            <Field label="Page name" name="title" required maxLength={120} />
            <Field label="Address" help="The part after the website name, for example about/our-team" name="path" required maxLength={200} />
            <fieldset>
              <legend className="font-semibold">Start from</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[...Object.entries(BUILT_IN).map(([key, t]) => ({ id: key, ...t })), ...templates].map((t) => (
                  <label key={t.id} className="flex cursor-pointer gap-3 rounded-xl border border-edge bg-panel p-3 has-checked:border-brand has-checked:bg-brand-soft">
                    <input suppressHydrationWarning type="radio" name="template" value={t.id} defaultChecked={t.id === "blank"} className="mt-1 h-4 w-4 shrink-0 accent-brand" />
                    <span><span className="font-semibold">{t.name}</span>{t.description && <span className="block text-sm text-dim">{t.description}</span>}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </ActionForm>
        </section>
      )}
      {templates.length > 0 && can(staff.role, "content.delete") && (
        <section className="adm-card max-w-3xl">
          <h2 className="mb-3 text-xl font-bold">Your templates</h2>
          <ul className="divide-y divide-line">
            {templates.map((t) => (
              <li key={t.id} className="py-2">
                <details>
                  <summary className="cursor-pointer py-2">{t.name}: <span className="text-bad underline">delete</span></summary>
                  <p className="mb-3">This cannot be undone. Pages made from it stay as they are.</p>
                  <ActionForm quiet action={deleteTemplate} submit="Delete template"><input type="hidden" name="id" value={t.id} /></ActionForm>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
