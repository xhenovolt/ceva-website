import { DonationMethods } from "@/components/admin/donation-methods";
import { requirePageStaff } from "@/lib/admin/page";
import { listMethods } from "@/lib/donations";

export const metadata = { title: "Donations" };
// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function DonationsPage() {
  await requirePageStaff("donation.manage");
  return <DonationMethods methods={await listMethods()} />;
}
