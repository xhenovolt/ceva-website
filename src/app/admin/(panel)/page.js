import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { requirePageStaff } from "@/lib/admin/page";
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
  const [settings, logs] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "site" } }),
    can(staff.role, "audit.view")
      ? prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } })
      : [],
  ]);
  const missing = MISSING.filter(([key]) => !settings?.value?.[key]);
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Welcome, {staff.name}</h1>
      {denied && <p role="alert" className="border-l-4 border-red-700 bg-red-50 px-3 py-2 text-red-900">Your role does not allow that page.</p>}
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
