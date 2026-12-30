import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field, inputClass } from "@/components/admin/fields";
import { requirePageStaff } from "@/lib/admin/page";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { duplicatePage, publishFromForm, restoreVersion, savePageDetails, schedulePage, trashPage, unpublishPage } from "../actions";

export const metadata = { title: "Page settings" };
export const instant = false;

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

export default async function PageSettings({ params }) {
  const staff = await requirePageStaff();
  const { id } = await params;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) notFound();
  const versions = await prisma.version.findMany({
    where: { entityType: "page", entityId: id }, orderBy: { createdAt: "desc" }, take: 40,
    select: { id: true, label: true, authorId: true, createdAt: true },
  });
  const people = await prisma.staff.findMany({ where: { id: { in: versions.map((v) => v.authorId).filter(Boolean) } }, select: { id: true, name: true } });
  const names = new Map(people.map((p) => [p.id, p.name]));
  const live = isLive(page);
  const changed = hasChanges(page);
  const mayPublish = can(staff.role, "content.publish");
  const hiddenId = <input type="hidden" name="id" value={id} />;

  return (
    <div className="space-y-10">
      <div>
        <Link href="/admin/pages" className="text-blue-800 underline">Back to pages</Link>
        <h1 className="mt-2 text-3xl font-bold">{page.title}</h1>
        <p className="mt-1">
          {live ? <>Live at <a href={page.path} className="text-blue-800 underline">{page.path}</a>{changed && ", with changes not published yet"}</>
            : page.status === "SCHEDULED" ? `Goes live ${time.format(page.publishAt)}, Uganda time` : "Draft. Visitors cannot see it."}
        </p>
        <p className="mt-2 flex gap-5">
          {can(staff.role, "content.draft") && <Link href={`/admin/pages/${id}/edit`} className="font-semibold text-blue-800 underline">Edit page</Link>}
          <Link href={`/admin/pages/${id}/preview`} className="text-blue-800 underline">Preview draft</Link>
        </p>
      </div>
      {mayPublish && (
        <>
          <section className="max-w-lg space-y-4">
            <h2 className="text-xl font-bold">Publishing</h2>
            {(!live || changed) && <ActionForm action={publishFromForm} submit={live ? "Publish changes" : "Publish now"}>{hiddenId}</ActionForm>}
            {live || page.status === "SCHEDULED" ? (
              <ActionForm action={unpublishPage} submit={live ? "Take off the website" : "Cancel the schedule"}>{hiddenId}</ActionForm>
            ) : (
              <ActionForm action={schedulePage} submit="Schedule">
                {hiddenId}
                <Field label="Or publish later" help="Uganda time" name="when"><input suppressHydrationWarning id="when" name="when" type="datetime-local" required aria-describedby="when-help" className={inputClass} /></Field>
              </ActionForm>
            )}
          </section>
          <section className="max-w-lg">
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
      <section>
        <h2 className="mb-3 text-xl font-bold">History</h2>
        {!versions.length && <p>Nothing yet. A copy is kept each time someone edits or publishes.</p>}
        <ul className="divide-y divide-slate-300">
          {versions.map((v) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <span>{time.format(v.createdAt)} · {v.label}{names.has(v.authorId) && ` · ${names.get(v.authorId)}`}</span>
              <span className="flex flex-wrap items-center gap-4">
                <Link href={`/admin/pages/${id}/preview?version=${v.id}`} className="text-blue-800 underline">Look</Link>
                {mayPublish && <ActionForm action={restoreVersion} submit="Restore" className="flex flex-wrap items-center gap-2">{hiddenId}<input type="hidden" name="versionId" value={v.id} /></ActionForm>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Copy or remove</h2>
        {can(staff.role, "content.draft") && <ActionForm action={duplicatePage} submit="Make a copy">{hiddenId}</ActionForm>}
        {can(staff.role, "content.delete") && (
          <details>
            <summary className="cursor-pointer py-2 text-red-800 underline">Move to trash</summary>
            <p className="mb-3">This also takes the page off the website. You can restore it as a draft.</p>
            <ActionForm action={trashPage} submit="Move to trash">{hiddenId}</ActionForm>
          </details>
        )}
      </section>
    </div>
  );
}
