import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { MessagesChart, Stat } from "@/components/admin/dashboard";
import { Icon } from "@/components/admin/icons";
import { StateBadge } from "@/components/admin/ui";
import { getCounts, messagesByWeek, recentPages } from "@/lib/admin/dashboard";
import { requirePageStaff } from "@/lib/admin/page";
import { recentDonationChanges } from "@/lib/donations";
import { countNew } from "@/lib/forms/store";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const MISSING = [
  ["phone", "Phone number"],
  ["whatsapp", "WhatsApp number"],
  ["address", "Office address"],
  ["officeHours", "Office hours"],
];
const SHORTCUTS = [
  { href: "/admin/pages", label: "Add a page", icon: "plus", needs: "content.draft" },
  { href: "/admin/entries", label: "Write news", icon: "entries", needs: "content.draft" },
  { href: "/admin/media", label: "Upload photos", icon: "media", needs: "media.upload" },
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function DashboardPage({ searchParams }) {
  const staff = await requirePageStaff();
  const { denied } = await searchParams;
  const mayRead = can(staff.role, "inbox.manage");
  const mayEdit = can(staff.role, "content.draft");
  const [settings, logs, waiting, giving, counts, weeks, pages] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "site" } }),
    can(staff.role, "audit.view")
      ? prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } })
      : [],
    mayRead ? countNew() : 0,
    can(staff.role, "donation.manage") ? recentDonationChanges() : [],
    getCounts(),
    mayRead ? messagesByWeek() : null,
    recentPages(),
  ]);
  const missing = MISSING.filter(([key]) => !settings?.value?.[key]);
  const shortcuts = SHORTCUTS.filter((s) => can(staff.role, s.needs));
  return (
    <div className="space-y-6">
      {denied && <p role="alert" className="rounded-xl border-l-4 border-bad bg-bad-soft px-4 py-3 text-bad">Your role does not allow that page.</p>}
      <div>
        <div className="adm-banner flex flex-wrap items-center justify-between gap-4 px-6 pb-20 pt-8 md:px-8">
          <div>
            <h1 className="text-3xl font-bold wrap-anywhere">Welcome, {staff.name}</h1>
            <p className="mt-1 text-lg">{waiting > 0 ? `${waiting === 1 ? "1 new message is" : `${waiting} new messages are`} waiting for you.` : "Here is how the website is doing."}</p>
          </div>
          {shortcuts.length > 0 && <div className="flex flex-wrap gap-2">{shortcuts.map((s) => <Link key={s.label} href={s.href} className="adm-btn"><Icon name={s.icon} />{s.label}</Link>)}</div>}
        </div>
        <div className="relative z-10 -mt-12 grid gap-4 px-3 sm:grid-cols-2 md:px-6 xl:grid-cols-3">
          <Stat href="/admin/pages" icon="pages" label="Pages live" value={counts.livePages} total={counts.pages} />
          <Stat href="/admin/entries" icon="entries" label="News and stories live" value={counts.liveEntries} total={counts.entries} />
          <Stat href="/admin/media?view=todo" icon="media" label="Photos ready" value={counts.files - counts.filesToCheck} total={counts.files} note={counts.filesToCheck ? `${counts.filesToCheck} need a description or consent` : undefined} />
        </div>
      </div>
      {giving.length > 0 && (
        <section className="rounded-2xl border-l-4 border-bad bg-bad-soft p-5">
          <h2 className="mb-1 text-lg font-bold">Donation details changed this week</h2>
          <p className="mb-4">If you do not recognise a change, <Link href="/admin/donations" className="font-semibold text-brand underline">take those details off the website</Link> and speak to the person named.</p>
          <ActivityList logs={giving} />
        </section>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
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
