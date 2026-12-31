import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field } from "@/components/admin/fields";
import { inputClass } from "@/components/admin/styles";
import { VersionList } from "@/components/admin/version-list";
import { requirePageStaff } from "@/lib/admin/page";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { duplicatePage, publishFromForm, restoreVersion, savePageDetails, saveTemplate, schedulePage, trashPage, unpublishPage } from "../actions";

export const metadata = { title: "Page settings" };
export const instant = false;

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

export default async function PageSettings({ params }) {
  const staff = await requirePageStaff();
  const { id } = await params;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) notFound();
  const live = isLive(page);
  const changed = hasChanges(page);
  const mayPublish = can(staff.role, "content.publish");
  const hiddenId = <input type="hidden" name="id" value={id} />;

  return (
    <div className="adm-grid">
      <div>
        <Link href="/admin/pages" className="text-sm font-semibold text-brand hover:underline">← Back to pages</Link>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl">{page.title}</h1>
        <p className="mt-1">
          {live ? <>Live at <a href={page.path} className="text-brand underline">{page.path}</a>{changed && ", with changes not published yet"}</>
            : page.status === "SCHEDULED" ? `Goes live ${time.format(page.publishAt)}, Uganda time` : "Draft. Visitors cannot see it."}
        </p>
        <p className="mt-3 flex flex-wrap gap-1">
          {can(staff.role, "content.draft") && <Link href={`/admin/pages/${id}/edit`} className="adm-btn adm-btn-soft">Edit page</Link>}
          {can(staff.role, "content.draft") && <Link href={`/admin/pictures/${id}`} className="adm-btn adm-btn-soft">Change pictures</Link>}
          <Link href={`/admin/pages/${id}/preview`} className="adm-btn adm-btn-ghost">Preview draft</Link>
        </p>
      </div>
      {mayPublish && (
        <>
          <section className="adm-card space-y-4">
            <h2 className="text-xl font-bold">Publishing</h2>
            {(!live || changed) && <ActionForm action={publishFromForm} submit={live ? "Publish changes" : "Publish now"}>{hiddenId}</ActionForm>}
            {live || page.status === "SCHEDULED" ? (
              <ActionForm quiet action={unpublishPage} submit={live ? "Take off the website" : "Cancel the schedule"}>{hiddenId}</ActionForm>
            ) : (
              <ActionForm action={schedulePage} submit="Schedule">
                {hiddenId}
                <Field label="Or publish later" help="Uganda time" name="when"><input suppressHydrationWarning id="when" name="when" type="datetime-local" required aria-describedby="when-help" className={inputClass} /></Field>
              </ActionForm>
            )}
          </section>
          <section className="adm-card">
            <h2 className="mb-3 text-xl font-bold">Name, address and search</h2>
            <ActionForm action={savePageDetails} submit="Save details">
              {hiddenId}
              <Field label="Page name" name="title" defaultValue={page.title} required maxLength={120} />
              <Field label="Address" help="If the page has been live, its old address will lead here." name="path" defaultValue={page.path} required maxLength={200} />
              <Field label="Search title" help="Optional. Shown in Google and when shared. Up to 70 characters." name="seoTitle" defaultValue={page.seo.title ?? ""} maxLength={70} />
              <Field label="Search description" help="One or two sentences. Up to 170 characters." name="seoDescription" defaultValue={page.seo.description ?? ""} maxLength={170} />
            </ActionForm>
          </section>
        </>
      )}
      <VersionList entityType="page" id={id} previewHref={`/admin/pages/${id}/preview`} restore={mayPublish ? restoreVersion : null} />
      <section className="adm-card space-y-4">
        <h2 className="text-xl font-bold">Copy or remove</h2>
        {can(staff.role, "content.draft") && <ActionForm action={duplicatePage} submit="Make a copy">{hiddenId}</ActionForm>}
        {mayPublish && (
          <details>
            <summary className="cursor-pointer py-2 text-brand underline">Save as a template</summary>
            <ActionForm action={saveTemplate} submit="Save template">
              {hiddenId}
              <Field label="Template name" name="name" required maxLength={60} />
              <Field label="When to use it" help="Optional. Shown when someone adds a page." name="description" maxLength={160} />
            </ActionForm>
          </details>
        )}
        {can(staff.role, "content.delete") && (
          <details>
            <summary className="cursor-pointer py-2 text-bad underline">Move to trash</summary>
            <p className="mb-3">This also takes the page off the website. You can restore it as a draft.</p>
            <ActionForm quiet action={trashPage} submit="Move to trash">{hiddenId}</ActionForm>
          </details>
        )}
      </section>
    </div>
  );
}
