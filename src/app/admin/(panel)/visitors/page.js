import { VisitorsReport } from "@/components/admin/visitors";
import { requirePageStaff } from "@/lib/admin/page";
import { STEPS, visitReport } from "@/lib/visits/store";

export const metadata = { title: "Visitors" };

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function VisitorsPage({ searchParams }) {
  await requirePageStaff();
  const asked = (await searchParams).days;
  const days = Object.hasOwn(STEPS, asked ?? "") ? Number(asked) : 30;
  return <VisitorsReport days={days} report={await visitReport(days)} />;
}
