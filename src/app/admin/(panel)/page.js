import { Home } from "@/components/admin/home";
import { getHome } from "@/lib/admin/dashboard";
import { requirePageStaff } from "@/lib/admin/page";

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function DashboardPage({ searchParams }) {
  const staff = await requirePageStaff();
  const { denied } = await searchParams;
  return <Home staff={staff} home={await getHome(staff.role)} denied={denied} />;
}
