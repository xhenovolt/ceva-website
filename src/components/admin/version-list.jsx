import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ActionForm } from "./fields";

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

/** Earlier copies of a page or shared section, with a way to look at each and bring it back. */
export async function VersionList({ entityType, id, previewHref, restore }) {
  const versions = await prisma.version.findMany({
    where: { entityType, entityId: id }, orderBy: { createdAt: "desc" }, take: 40,
    select: { id: true, label: true, authorId: true, createdAt: true },
  });
  const people = await prisma.staff.findMany({ where: { id: { in: versions.map((v) => v.authorId).filter(Boolean) } }, select: { id: true, name: true } });
  const names = new Map(people.map((p) => [p.id, p.name]));
  return (
    <section className="adm-card">
      <h2 className="mb-3 text-xl font-bold">History</h2>
      {!versions.length && <p>Nothing yet. A copy is kept each time someone edits or publishes.</p>}
      <ul className="divide-y divide-line">
        {versions.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
            <span>{time.format(v.createdAt)} · {v.label}{names.has(v.authorId) && ` · ${names.get(v.authorId)}`}</span>
            <span className="flex flex-wrap items-center gap-4">
              <Link href={`${previewHref}?version=${v.id}`} className="adm-btn adm-btn-ghost">Look</Link>
              {restore && (
                <ActionForm action={restore} submit="Restore" className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="id" value={id} /><input type="hidden" name="versionId" value={v.id} />
                </ActionForm>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
