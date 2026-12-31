import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { requirePageStaff } from "@/lib/admin/page";
import { recentDonationChanges } from "@/lib/donations";
import { countNew } from "@/lib/forms/store";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const MISSING = [
  ["phone", "Phone number"],
  ["whatsapp", "WhatsApp number"],
  ["address", "Office address"],
  ["officeHours", "Office hours"],
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function DashboardPage({ searchParams }) {
  const staff = await requirePageStaff();
  const { denied } = await searchParams;
  const [settings, logs, waiting, giving] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "site" } }),
    can(staff.role, "audit.view")
      ? prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } })
      : [],
    can(staff.role, "inbox.manage") ? countNew() : 0,
    can(staff.role, "donation.manage") ? recentDonationChanges() : [],
  ]);
  const missing = MISSING.filter(([key]) => !settings?.value?.[key]);
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Welcome, {staff.name}</h1>
      {denied && <p role="alert" className="border-l-4 border-red-700 bg-red-50 px-3 py-2 text-red-900">Your role does not allow that page.</p>}
      {waiting > 0 && <p><Link href="/admin/inbox" className="font-semibold text-blue-800 underline">{waiting === 1 ? "1 new message" : `${waiting} new messages`} in the inbox</Link></p>}
      {giving.length > 0 && (
        <section className="border-l-4 border-red-700 bg-red-50 p-4">
          <h2 className="mb-2 text-xl font-bold">Donation details changed this week</h2>
          <p className="mb-2">If you do not recognise a change, <Link href="/admin/donations" className="text-blue-800 underline">take those details off the website</Link> and speak to the person named.</p>
          <ActivityList logs={giving} />
        </section>
      )}
      {missing.length > 0 && (
        <section>
          <h2 className="mb-2 text-xl font-bold">Still missing</h2>
          <ul className="list-disc pl-5">{missing.map(([key, label]) => <li key={key}>{label}</li>)}</ul>
          {can(staff.role, "settings.manage") && <Link href="/admin/settings" className="mt-2 inline-block text-blue-800 underline">Open site settings</Link>}
        </section>
      )}
      {can(staff.role, "audit.view") && (
        <section>
          <h2 className="mb-2 text-xl font-bold">Recent activity</h2>
          <ActivityList logs={logs} />
        </section>
      )}
    </div>
  );
}
