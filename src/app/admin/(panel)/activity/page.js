import { ActivityList } from "@/components/admin/activity-list";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Activity log" };

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function ActivityPage() {
  await requirePageStaff("audit.view");
  const logs = await prisma.auditLog.findMany({ take: 100, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } });
  return (
    <div className="space-y-6">
      <PageHead title="Activity log">The latest 100 changes, newest first. Nobody can edit this list.</PageHead>
      <div className="adm-card"><ActivityList logs={logs} /></div>
    </div>
  );
}
