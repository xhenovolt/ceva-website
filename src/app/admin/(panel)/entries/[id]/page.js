import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field } from "@/components/admin/fields";
import { inputClass } from "@/components/admin/styles";
import { VersionList } from "@/components/admin/version-list";
import { requirePageStaff } from "@/lib/admin/page";
import { COLLECTIONS, entryPath, isCollection } from "@/lib/collections";
import { entryHasChanges } from "@/lib/entries";
import { isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { publishEntryFromForm, restoreEntry, saveEntryDetails, scheduleEntry, trashEntry, unpublishEntry } from "../actions";

export const metadata = { title: "Entry settings" };
export const instant = false;

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

export default async function EntrySettings({ params }) {
  const staff = await requirePageStaff();
  const { id } = await params;
  const entry = await prisma.entry.findFirst({ where: { id, deletedAt: null } });
  if (!entry || !isCollection(entry.type)) notFound();
  const { label, base } = COLLECTIONS[entry.type];
  const path = entryPath(entry.type, entry.slug);
  const live = isLive(entry);
  const changed = entryHasChanges(entry);
  const scheduled = !live && entry.status === "SCHEDULED";
  const hiddenId = <input type="hidden" name="id" value={id} />;
  return (
    <div className="adm-grid">
      <div>
        <Link href={`/admin/entries?type=${entry.type}`} className="text-sm font-semibold text-brand hover:underline">← Back to {label.toLowerCase()}</Link>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl wrap-anywhere">{entry.title}</h1>
        <p className="mt-1">
          {live ? <>{path ? <>Live at <a href={path} className="text-brand underline">{path}</a></> : "Live, in lists"}{changed && ", with changes not published yet"}</>
            : scheduled ? `Goes live ${time.format(entry.publishAt)}, Uganda time` : "Draft. Visitors cannot see it."}
        </p>
        {can(staff.role, "content.draft") && <p className="mt-3"><Link href={`/admin/entries/${id}/edit`} className="adm-btn adm-btn-soft">Edit</Link></p>}
      </div>
      {can(staff.role, "content.publish") && (
        <>
          <section className="adm-card space-y-4">
            <h2 className="text-xl font-bold">Publishing</h2>
            {(!live || changed) && <ActionForm action={publishEntryFromForm} submit={live ? "Publish changes" : "Publish now"}>{hiddenId}</ActionForm>}
            {live || scheduled ? <ActionForm quiet action={unpublishEntry} submit={live ? "Take off the website" : "Cancel the schedule"}>{hiddenId}</ActionForm> : (
              <ActionForm action={scheduleEntry} submit="Schedule">
                {hiddenId}
                <Field label="Or publish later" help="Uganda time" name="when"><input suppressHydrationWarning id="when" name="when" type="datetime-local" required aria-describedby="when-help" className={inputClass} /></Field>
              </ActionForm>
            )}
          </section>
          {base && (
            <section className="adm-card">
              <h2 className="mb-3 text-xl font-bold">Address and search</h2>
              <ActionForm action={saveEntryDetails} submit="Save details">
                {hiddenId}
                <Field label="Address" help={`The part after ${base}/. If it has been live, the old address will lead here.`} name="slug" defaultValue={entry.slug} required maxLength={100} />
                <Field label="Search title" help="Optional. Shown in Google and when shared. Up to 70 characters." name="seoTitle" defaultValue={entry.seo.title ?? ""} maxLength={70} />
                <Field label="Search description" help="Optional. Without it, the summary is used. Up to 170 characters." name="seoDescription" defaultValue={entry.seo.description ?? ""} maxLength={170} />
              </ActionForm>
            </section>
          )}
        </>
      )}
      <VersionList entityType="entry" id={id} previewHref={`/admin/entries/${id}/preview`} restore={can(staff.role, "content.publish") ? restoreEntry : null} />
      {can(staff.role, "content.delete") && (
        <details className="adm-card">
          <summary className="cursor-pointer py-2 text-bad underline">Move to trash</summary>
          <p className="mb-3">This also takes it off the website. You can restore it as a draft.</p>
          <ActionForm quiet action={trashEntry} submit="Move to trash">{hiddenId}</ActionForm>
        </details>
      )}
    </div>
  );
}
