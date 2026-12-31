import Link from "next/link";
import { EntryListForm } from "@/components/admin/entry-list";
import { ActionForm, Field } from "@/components/admin/fields";
import { buttonClass, inputClass, quietButton } from "@/components/admin/styles";
import { Empty, PageHead, StateBadge } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { pagesShowing } from "@/lib/admin/dashboard";
import { COLLECTIONS, entryPath, isCollection, showWhen } from "@/lib/collections";
import { entryHasChanges } from "@/lib/entries";
import { isLive } from "@/lib/pages";
import { mediaUrl } from "@/lib/media/rules";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createEntry } from "./actions";

export const metadata = { title: "News, stories and more" };
export const instant = false;

const SIZE = 50;
const STATES = { DRAFT: "Drafts", SCHEDULED: "Scheduled", PUBLISHED: "Live" };
const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

function State({ entry }) {
  return <StateBadge live={isLive(entry)} changed={entryHasChanges(entry)} scheduled={entry.status === "SCHEDULED" && `Goes live ${time.format(entry.publishAt)}`} />;
}

function Thumb({ picture }) {
  // eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route
  return picture ? <img src={mediaUrl(picture.id, { w: 320, ratio: "4x3" })} alt="" loading="lazy" className="aspect-4/3 w-20 rounded-lg bg-soft object-cover" /> : null;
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
  const [entries, count, shownOn] = await Promise.all([
    prisma.entry.findMany({ where, orderBy: sorted ? [{ order: "asc" }, { createdAt: "asc" }] : [{ updatedAt: "desc" }, { id: "asc" }], skip: (page - 1) * SIZE, take: SIZE }),
    prisma.entry.count({ where }),
    pagesShowing(type),
  ]);
  const mayPublish = can(staff.role, "content.publish");
  const mayEdit = can(staff.role, "content.draft");
  const address = (more) => `/admin/entries?${new URLSearchParams({ type, ...(trash && { view: "trash" }), ...(state && { state }), ...(q && { q }), ...more })}`;
  const buttons = !mayPublish ? [] : trash ? [["untrash", "Restore as drafts"]] : [["publish", "Publish"], ["unpublish", "Take off the website"], ["trash", "Move to trash"]];
  const mayMove = sorted && mayPublish && !trash && !q && !state && count <= SIZE;

  return (
    <div className="space-y-6">
      <nav aria-label="Kinds of entry" className="adm-tabs">
        {Object.entries(COLLECTIONS).map(([key, c]) => <Link key={key} href={`/admin/entries?type=${key}`} aria-current={key === type ? "page" : undefined} className="adm-tab">{c.label}</Link>)}
      </nav>
      <PageHead title={trash ? `${label} in the trash` : label} actions={<Link href={`/admin/entries?type=${type}${trash ? "" : "&view=trash"}`} className="adm-btn adm-btn-ghost">{trash ? "Back to the list" : "Trash"}</Link>} />
      {!trash && mayEdit && (
        <ActionForm action={createEntry} submit={`Add ${/^[aeiou]/.test(add) ? "an" : "a"} ${add}`} className="adm-card flex flex-wrap items-end gap-3">
          <input type="hidden" name="type" value={type} />
          <div className="grow basis-60"><Field label={nameLabel} name="title" id="new-title" required maxLength={140} autoFocus={query.add === "1"} /></div>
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
      {!entries.length ? <Empty>{trash ? "The trash is empty." : q || state ? "Nothing matches." : "Nothing here yet."}</Empty> : (
        <EntryListForm key={type + trash} buttons={buttons}>
          <ul className="adm-list">
            {entries.map((entry, i) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                {buttons.length > 0 && <label className="grid min-h-11 min-w-8 place-items-center"><input suppressHydrationWarning type="checkbox" name="id" value={entry.id} className="h-5 w-5 accent-brand" /><span className="sr-only">Tick {entry.title}</span></label>}
                <Thumb picture={entry.data.picture ?? entry.data.pictures?.[0]?.picture} />
                <div className="min-w-0 flex-1 basis-52">
                  <p className="font-semibold wrap-anywhere">{entry.title}</p>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"><State entry={entry} />{(entry.data.starts || entry.data.date) && <span>{showWhen(entry.data.starts || entry.data.date)}</span>}{base && !trash && <span className="break-all text-dim">{entryPath(type, entry.slug)}</span>}</p>
                </div>
                {!trash && (
                  <div className="flex flex-wrap items-center gap-1">
                    {mayMove && (
                      <span className="flex gap-1">
                        <button suppressHydrationWarning name="do" value={`up:${entry.id}`} disabled={i === 0} aria-label={`Move ${entry.title} up`} className={quietButton}>↑</button>
                        <button suppressHydrationWarning name="do" value={`down:${entry.id}`} disabled={i === entries.length - 1} aria-label={`Move ${entry.title} down`} className={quietButton}>↓</button>
                      </span>
                    )}
                    {mayEdit && <Link href={`/admin/entries/${entry.id}/edit`} className="adm-btn adm-btn-soft">Edit<span className="sr-only"> {entry.title}</span></Link>}
                    <Link href={`/admin/entries/${entry.id}`} className="adm-btn adm-btn-ghost">Settings and history<span className="sr-only"> of {entry.title}</span></Link>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </EntryListForm>
      )}
      <div className="flex gap-5">
        {page > 1 && <Link href={address({ page: page - 1 })} className="adm-btn adm-btn-ghost">Previous</Link>}
        {page * SIZE < count && <Link href={address({ page: page + 1 })} className="adm-btn adm-btn-ghost">Next</Link>}
      </div>
      {!trash && (shownOn.length
        ? <p className="text-sm text-dim">Whatever you publish here appears by itself on: {shownOn.map((p, i) => <span key={p.id}>{i > 0 && ", "}<a href={p.path} target="_blank" rel="noreferrer" className="text-brand underline">{p.title}</a></span>)}.</p>
        : <p className="rounded-xl border-l-4 border-warn bg-warn-soft px-4 py-3">No live page has a list of these yet, so visitors will not find them. Edit a page, add the block called List of entries, choose {label}, and publish the page.</p>)}
    </div>
  );
}
