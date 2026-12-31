import Link from "next/link";
import { Badge, PageHead, StateBadge } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { parsePage } from "@/lib/blocks/data";
import { picturePlaces } from "@/lib/blocks/pictures";
import { isPublic, mediaUrl } from "@/lib/media/rules";
import { hasChanges, isLive } from "@/lib/pages";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Pictures on pages" };
export const instant = false;

const SHOWN = 5;
const ELSEWHERE = [
  { href: "/admin/brand", label: "Logo and browser icon", needs: "theme.manage" },
  { href: "/admin/entries?type=event", label: "Pictures of events", needs: "content.draft" },
  { href: "/admin/entries?type=news", label: "Pictures in news", needs: "content.draft" },
  { href: "/admin/entries?type=album", label: "Photo albums", needs: "content.draft" },
  { href: "/admin/entries?type=team", label: "Photos of the team and board", needs: "content.draft" },
  { href: "/admin/sections", label: "Shared sections", needs: "content.draft" },
];

export default async function PicturesPage() {
  const staff = await requirePageStaff("content.draft");
  const [pages, media] = await Promise.all([
    prisma.page.findMany({ where: { deletedAt: null }, orderBy: { path: "asc" } }),
    prisma.media.findMany({ where: { deletedAt: null }, select: { id: true, alt: true, consent: true, mimeType: true, updatedAt: true } }),
  ]);
  const files = new Map(media.map((file) => [file.id, file]));
  const rows = pages.map((page) => {
    const spots = picturePlaces(parsePage(page.draft).content).filter((section) => !section.hidden).flatMap((section) => section.spots);
    const used = [...new Set(spots.map((spot) => spot.value?.id).filter(Boolean))];
    return { page, used, empty: spots.length - spots.filter((spot) => spot.value).length, waiting: used.filter((id) => !isPublic(files.get(id))).length };
  });

  return (
    <div className="space-y-6">
      <PageHead title="Pictures on pages">Choose a page to see its pictures section by section. You can change, add, move or remove any of them.</PageHead>
      <ul className="grid gap-4 md:grid-cols-2">
        {rows.map(({ page, used, empty, waiting }) => (
          <li key={page.id} className="adm-card flex min-w-0 flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold wrap-anywhere">{page.title}</h2>
              <p className="flex flex-wrap items-center gap-2 text-sm"><StateBadge live={isLive(page)} changed={hasChanges(page)} scheduled={page.status === "SCHEDULED" && "Scheduled"} />{waiting > 0 && <Badge tone="warn">{waiting} not ready for visitors</Badge>}</p>
            </div>
            {used.length > 0 && (
              <div aria-hidden="true" className="grid grid-cols-5 gap-1.5">
                {used.slice(0, SHOWN).map((id) => (
                  // eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route
                  <img key={id} src={mediaUrl(id, { w: 320, ratio: "4x3", v: files.get(id)?.updatedAt.getTime() })} alt="" loading="lazy" className="aspect-4/3 w-full rounded-md bg-soft object-cover" />
                ))}
              </div>
            )}
            <p className="text-sm text-dim">{used.length === 1 ? "1 picture" : `${used.length} pictures`}{empty > 0 && `, and ${empty} ${empty === 1 ? "place" : "places"} without one`}</p>
            <p className="mt-auto"><Link href={`/admin/pictures/${page.id}`} className="adm-btn adm-btn-soft">Change pictures<span className="sr-only"> of {page.title}</span></Link></p>
          </li>
        ))}
      </ul>
      <section className="adm-card">
        <h2 className="mb-2 text-lg font-bold">Pictures kept elsewhere</h2>
        <ul className="flex flex-wrap gap-1">{ELSEWHERE.filter((e) => can(staff.role, e.needs)).map((e) => <li key={e.href}><Link href={e.href} className="adm-btn adm-btn-soft">{e.label}</Link></li>)}</ul>
      </section>
    </div>
  );
}
