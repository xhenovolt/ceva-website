import Link from "next/link";
import { MapPlaces } from "@/components/admin/map-places";
import { Empty, PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { listMaps } from "@/lib/maps";

export const metadata = { title: "Map" };
export const instant = false;

export default async function MapPage() {
  await requirePageStaff("content.publish");
  const maps = await listMaps();
  return (
    <div className="space-y-6">
      <PageHead title="Map">Choose the place that visitors see on the Google map.</PageHead>
      {maps.length ? <MapPlaces maps={maps} /> : <Empty>No page has a map yet. Open a page with “Edit”, and drag “Google map” onto it.</Empty>}
      <p className="text-dim">To add a map to another page, open <Link href="/admin/pages" className="text-brand underline">Pages</Link>, press Edit, and drag “Google map” onto it.</p>
    </div>
  );
}
