import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field } from "@/components/admin/fields";
import { VersionList } from "@/components/admin/version-list";
import { requirePageStaff } from "@/lib/admin/page";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { findSectionPages, sectionHasChanges } from "@/lib/sections";
import { publishSectionFromForm, renameSection, restoreSection, trashSection } from "../actions";

export const metadata = { title: "Shared section" };
export const instant = false;

export default async function SectionSettings({ params }) {
  const staff = await requirePageStaff();
  const { id } = await params;
  const section = await prisma.section.findFirst({ where: { id, deletedAt: null } });
  if (!section) notFound();
  const pages = await findSectionPages(id);
  const mayPublish = can(staff.role, "content.publish");
  const hiddenId = <input type="hidden" name="id" value={id} />;
  return (
    <div className="adm-grid">
      <div>
        <Link href="/admin/sections" className="text-sm font-semibold text-brand hover:underline">← Back to shared sections</Link>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl">{section.name}</h1>
        <p className="mt-1">{!section.published ? "Draft. Publish it before you publish a page that shows it." : sectionHasChanges(section) ? "Published, with changes not published yet" : "Published"}</p>
        <p className="mt-3 flex flex-wrap gap-1">
          {can(staff.role, "content.draft") && <Link href={`/admin/sections/${id}/edit`} className="adm-btn adm-btn-soft">Edit section</Link>}
          <Link href={`/admin/sections/${id}/preview`} className="adm-btn adm-btn-ghost">Preview draft</Link>
        </p>
      </div>
      <section className="adm-card">
        <h2 className="mb-3 text-xl font-bold">Used on</h2>
        {!pages.length && <p>No pages yet.</p>}
        <ul className="list-disc pl-5">{pages.map((page) => <li key={page.id}><Link href={`/admin/pages/${page.id}`} className="text-brand underline">{page.title}</Link></li>)}</ul>
      </section>
      {mayPublish && (
        <section className="adm-card space-y-6">
          {sectionHasChanges(section) && <ActionForm action={publishSectionFromForm} submit="Publish">{hiddenId}</ActionForm>}
          <ActionForm action={renameSection} submit="Save name">{hiddenId}<Field label="Name" name="name" defaultValue={section.name} required maxLength={120} /></ActionForm>
        </section>
      )}
      <VersionList entityType="section" id={id} previewHref={`/admin/sections/${id}/preview`} restore={mayPublish ? restoreSection : null} />
      {can(staff.role, "content.delete") && (
        <details className="adm-card">
          <summary className="cursor-pointer py-2 text-bad underline">Move to trash</summary>
          <p className="mb-3">You can only do this when no page uses it. You can restore it as a draft.</p>
          <ActionForm quiet action={trashSection} submit="Move to trash">{hiddenId}</ActionForm>
        </details>
      )}
    </div>
  );
}
