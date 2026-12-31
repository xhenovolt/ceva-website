import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { MessagesChart, Stat } from "@/components/admin/dashboard";
import { Icon } from "@/components/admin/icons";
import { StateBadge } from "@/components/admin/ui";
import { comingEvents, getCounts, latestPictures, messagesByWeek, recentPages } from "@/lib/admin/dashboard";
import { requirePageStaff } from "@/lib/admin/page";
import { recentDonationChanges } from "@/lib/donations";
import { showWhen } from "@/lib/collections";
import { entryHasChanges } from "@/lib/entries";
import { countNew } from "@/lib/forms/store";
import { mediaUrl } from "@/lib/media/rules";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { visitorsThisWeek } from "@/lib/visits/store";

const MISSING = [
  ["phone", "Phone number"],
  ["whatsapp", "WhatsApp number"],
  ["address", "Office address"],
  ["officeHours", "Office hours"],
];
const SHORTCUTS = [
  { href: "/admin/entries?type=event&add=1", label: "Add an event", words: "Date, place and picture", icon: "calendar", needs: "content.draft" },
  { href: "/admin/entries?type=news&add=1", label: "Write news", words: "Tell people what happened", icon: "entries", needs: "content.draft" },
  { href: "/admin/entries?type=album&add=1", label: "Make a photo album", words: "Many photos from one day", icon: "album", needs: "content.draft" },
  { href: "/admin/pictures", label: "Change pictures", words: "On any page, section by section", icon: "pictures", needs: "content.draft" },
  { href: "/admin/media", label: "Upload photos", words: "Keep them in the photo library", icon: "media", needs: "media.upload" },
  { href: "/admin/pages#add", label: "Add a page", words: "Start empty or from a template", icon: "plus", needs: "content.draft" },
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function DashboardPage({ searchParams }) {
  const staff = await requirePageStaff();
  const { denied } = await searchParams;
  const mayRead = can(staff.role, "inbox.manage");
  const mayEdit = can(staff.role, "content.draft");
  const [settings, logs, waiting, giving, counts, weeks, pages, events, pictures, people] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "site" } }),
    can(staff.role, "audit.view")
      ? prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } })
      : [],
    mayRead ? countNew() : 0,
    can(staff.role, "donation.manage") ? recentDonationChanges() : [],
    getCounts(),
    mayRead ? messagesByWeek() : null,
    recentPages(),
    comingEvents(),
    latestPictures(),
    visitorsThisWeek(),
  ]);
  const missing = MISSING.filter(([key]) => !settings?.value?.[key]);
  const shortcuts = SHORTCUTS.filter((s) => can(staff.role, s.needs));
  return (
    <div className="space-y-6">
      {denied && <p role="alert" className="rounded-xl border-l-4 border-bad bg-bad-soft px-4 py-3 text-bad">Your role does not allow that page.</p>}
      <div>
        <div className="adm-banner px-6 pb-20 pt-8 md:px-8">
          <div>
            <h1 className="text-3xl font-bold wrap-anywhere">Welcome, {staff.name}</h1>
            <p className="mt-1 text-lg">{waiting > 0 ? `${waiting === 1 ? "1 new message is" : `${waiting} new messages are`} waiting for you.` : "Here is how the website is doing."}</p>
          </div>
        </div>
        <div className="relative z-10 -mt-12 grid gap-4 px-3 sm:grid-cols-2 md:px-6 xl:grid-cols-4">
          <Stat href="/admin/visitors" icon="visitors" label="Visitors in 7 days" value={people.visitors} note={`${people.today} today`} />
          <Stat href="/admin/pages" icon="pages" label="Pages live" value={counts.livePages} total={counts.pages} />
          <Stat href="/admin/entries" icon="entries" label="News and stories live" value={counts.liveEntries} total={counts.entries} />
          <Stat href="/admin/media?view=todo" icon="media" label="Photos ready" value={counts.files - counts.filesToCheck} total={counts.files} note={counts.filesToCheck ? `${counts.filesToCheck} need a description or consent` : undefined} />
        </div>
      </div>
      {shortcuts.length > 0 && (
        <section aria-labelledby="todo">
          <h2 id="todo" className="mb-3 text-lg font-bold">What would you like to do?</h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shortcuts.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="adm-card flex h-full items-center gap-4 hover:text-brand">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name={s.icon} className="size-6" /></span>
                  <span><span className="block font-semibold">{s.label}</span><span className="block text-sm text-dim">{s.words}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {giving.length > 0 && (
        <section className="rounded-2xl border-l-4 border-bad bg-bad-soft p-5">
          <h2 className="mb-1 text-lg font-bold">Donation details changed this week</h2>
          <p className="mb-4">If you do not recognise a change, <Link href="/admin/donations" className="font-semibold text-brand underline">take those details off the website</Link> and speak to the person named.</p>
          <ActivityList logs={giving} />
        </section>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <section className="adm-card">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Upcoming events</h2><Link href="/admin/entries?type=event" className="adm-btn adm-btn-ghost">All events</Link></div>
            {!events.length && <p className="text-dim">Nothing planned yet.{mayEdit && " Add an event, and it will show here until it is over."}</p>}
            <ul className="divide-y divide-line">
              {events.map((event) => (
                <li key={event.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <span className="mr-auto min-w-0">
                    <Link href={mayEdit ? `/admin/entries/${event.id}/edit` : `/admin/entries/${event.id}`} className="block py-1 font-semibold wrap-anywhere hover:text-brand hover:underline">{event.title}</Link>
                    <span className="block text-sm text-dim">{[showWhen(event.data.starts) || "No date yet", event.data.place].filter(Boolean).join(" · ")}</span>
                  </span>
                  <StateBadge live={isLive(event)} changed={entryHasChanges(event)} scheduled={event.status === "SCHEDULED" && "Scheduled"} />
                </li>
              ))}
            </ul>
          </section>
          {weeks && <MessagesChart weeks={weeks} />}
          <section className="adm-card">
            <h2 className="mb-2 text-lg font-bold">Pages changed last</h2>
            <ul className="divide-y divide-line">
              {pages.map((page) => (
                <li key={page.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <Link href={mayEdit ? `/admin/pages/${page.id}/edit` : `/admin/pages/${page.id}`} className="mr-auto py-1 font-semibold hover:text-brand hover:underline">{page.title}</Link>
                  <StateBadge live={isLive(page)} changed={hasChanges(page)} scheduled={page.status === "SCHEDULED" && "Scheduled"} />
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          {pictures.length > 0 && (
            <section className="adm-card">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Newest pictures</h2><Link href="/admin/media" className="adm-btn adm-btn-ghost">All pictures</Link></div>
              <ul className="grid grid-cols-4 gap-2">
                {pictures.map((picture) => (
                  <li key={picture.id}>
                    <Link href={`/admin/media/${picture.id}`} className="block overflow-hidden rounded-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
                      <img src={mediaUrl(picture.id, { w: 320, ratio: "1x1", v: picture.updatedAt.getTime() })} alt={picture.alt || picture.filename} loading="lazy" className="aspect-square w-full bg-soft object-cover hover:opacity-80" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {missing.length > 0 && (
            <section className="adm-card">
              <h2 className="mb-2 text-lg font-bold">Still missing</h2>
              <ul className="space-y-1">{missing.map(([key, label]) => <li key={key} className="flex items-center gap-3"><span aria-hidden="true" className="size-4 rounded-full border-2 border-warn" />{label}</li>)}</ul>
              {can(staff.role, "settings.manage") && <Link href="/admin/settings" className="adm-btn adm-btn-soft mt-4">Open site settings</Link>}
            </section>
          )}
          {can(staff.role, "audit.view") && (
            <section className="adm-card">
              <h2 className="mb-4 text-lg font-bold">Recent activity</h2>
              <ActivityList logs={logs} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
