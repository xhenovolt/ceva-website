import { ActivityList } from "@/components/admin/activity-list";
import { requirePageStaff } from "@/lib/admin/page";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Activity log" };

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function ActivityPage() {
  await requirePageStaff("audit.view");
  const logs = await prisma.auditLog.findMany({ take: 100, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } });
  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Activity log</h1>
      <p className="mb-6">The latest 100 changes, newest first. Nobody can edit this list.</p>
      <ActivityList logs={logs} />
    </>
  );
}
