import Link from "next/link";
import { EntryListForm } from "@/components/admin/entry-list";
import { ActionForm, Field } from "@/components/admin/fields";
import { buttonClass, inputClass, quietButton } from "@/components/admin/styles";
import { requirePageStaff } from "@/lib/admin/page";
import { COLLECTIONS, entryPath, isCollection } from "@/lib/collections";
import { entryHasChanges } from "@/lib/entries";
import { isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createEntry } from "./actions";

export const metadata = { title: "News, stories and more" };
export const instant = false;

const SIZE = 50;
const STATES = { DRAFT: "Drafts", SCHEDULED: "Scheduled", PUBLISHED: "Live" };
const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

function stateOf(entry) {
  if (isLive(entry)) return entryHasChanges(entry) ? "Live, with changes not published yet" : "Live";
  return entry.status === "SCHEDULED" ? `Goes live ${time.format(entry.publishAt)}` : "Draft";
}

export default async function EntriesPage({ searchParams }) {
  const staff = await requirePageStaff();
  const query = await searchParams;
  const type = isCollection(query.type) ? query.type : "news";
  const trash = query.view === "trash";
  const state = Object.hasOwn(STATES, query.state ?? "") ? query.state : "";
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 1000);
  const { label, add, sorted, nameLabel = "Title", base } = COLLECTIONS[type];
  const where = { type, deletedAt: trash ? { not: null } : null, ...(state && { status: state }), ...(q && { OR: [{ title: { contains: q, mode: "insensitive" } }, { data: { path: ["topics"], string_contains: q, mode: "insensitive" } }] }) };
  const [entries, count] = await Promise.all([
    prisma.entry.findMany({ where, orderBy: sorted ? [{ order: "asc" }, { createdAt: "asc" }] : [{ updatedAt: "desc" }, { id: "asc" }], skip: (page - 1) * SIZE, take: SIZE }),
    prisma.entry.count({ where }),
  ]);
  const mayPublish = can(staff.role, "content.publish");
  const mayEdit = can(staff.role, "content.draft");
  const address = (more) => `/admin/entries?${new URLSearchParams({ type, ...(trash && { view: "trash" }), ...(state && { state }), ...(q && { q }), ...more })}`;
  const buttons = !mayPublish ? [] : trash ? [["untrash", "Restore as drafts"]] : [["publish", "Publish"], ["unpublish", "Take off the website"], ["trash", "Move to trash"]];
  const mayMove = sorted && mayPublish && !trash && !q && !state && count <= SIZE;

  return (
    <div className="space-y-6">
      <nav aria-label="Kinds of entry" className="flex flex-wrap gap-x-5">
        {Object.entries(COLLECTIONS).map(([key, c]) => <Link key={key} href={`/admin/entries?type=${key}`} aria-current={key === type ? "page" : undefined} className="py-2 text-blue-800 underline aria-[current=page]:font-bold aria-[current=page]:text-slate-900 aria-[current=page]:no-underline">{c.label}</Link>)}
      </nav>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-bold">{label}{trash && " in the trash"}</h1>
        <Link href={`/admin/entries?type=${type}${trash ? "" : "&view=trash"}`} className="text-blue-800 underline">{trash ? "Back to the list" : "Trash"}</Link>
      </div>
      {!trash && mayEdit && (
        <ActionForm action={createEntry} submit={`Add ${/^[aeiou]/.test(add) ? "an" : "a"} ${add}`} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="type" value={type} />
          <div className="grow basis-60"><Field label={nameLabel} name="title" id="new-title" required maxLength={140} /></div>
        </ActionForm>
      )}
      {(count > 8 || q || state) && (
        <form role="search" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="type" value={type} />{trash && <input type="hidden" name="view" value="trash" />}
          <div className="grow basis-52"><Field label="Search titles and topics" name="q" type="search" defaultValue={q} /></div>
          {!trash && (
            <label className="font-semibold">Show
              <select suppressHydrationWarning name="state" defaultValue={state} className={`${inputClass} font-normal`}><option value="">Everything</option>{Object.entries(STATES).map(([key, words]) => <option key={key} value={key}>{words}</option>)}</select>
            </label>
          )}
          <button suppressHydrationWarning className={buttonClass}>Show</button>
        </form>
      )}
      {!entries.length ? <p>{trash ? "The trash is empty." : q || state ? "Nothing matches." : "Nothing here yet."}</p> : (
        <EntryListForm key={type + trash} buttons={buttons}>
          <ul className="divide-y divide-slate-300 border-y border-slate-300">
            {entries.map((entry, i) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                {buttons.length > 0 && <label className="grid min-h-11 min-w-8 place-items-center"><input suppressHydrationWarning type="checkbox" name="id" value={entry.id} className="h-5 w-5 accent-blue-800" /><span className="sr-only">Tick {entry.title}</span></label>}
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold wrap-anywhere">{entry.title}</p>
                  <p className="text-sm">{stateOf(entry)}{base && !trash && <span className="break-all text-slate-600"> · {entryPath(type, entry.slug)}</span>}</p>
                </div>
                {!trash && (
                  <div className="flex flex-wrap items-center gap-x-5">
                    {mayMove && (
                      <span className="flex gap-1">
                        <button suppressHydrationWarning name="do" value={`up:${entry.id}`} disabled={i === 0} aria-label={`Move ${entry.title} up`} className={quietButton}>↑</button>
                        <button suppressHydrationWarning name="do" value={`down:${entry.id}`} disabled={i === entries.length - 1} aria-label={`Move ${entry.title} down`} className={quietButton}>↓</button>
                      </span>
                    )}
                    {mayEdit && <Link href={`/admin/entries/${entry.id}/edit`} className="py-2 font-semibold text-blue-800 underline">Edit<span className="sr-only"> {entry.title}</span></Link>}
                    <Link href={`/admin/entries/${entry.id}`} className="py-2 text-blue-800 underline">Settings and history<span className="sr-only"> of {entry.title}</span></Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </EntryListForm>
      )}
      <div className="flex gap-5">
        {page > 1 && <Link href={address({ page: page - 1 })} className="py-2 text-blue-800 underline">Previous</Link>}
        {page * SIZE < count && <Link href={address({ page: page + 1 })} className="py-2 text-blue-800 underline">Next</Link>}
      </div>
      {!trash && <p className="text-sm text-slate-600">To show a list on a page, add the block called List of entries. New entries then appear there by themselves.</p>}
    </div>
  );
}
