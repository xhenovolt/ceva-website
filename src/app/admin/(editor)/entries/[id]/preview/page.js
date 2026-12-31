import "@/components/blocks/blocks.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryPreview } from "@/components/admin/entry-preview";
import { requirePageStaff } from "@/lib/admin/page";
import { isCollection } from "@/lib/collections";
import { getTheme } from "@/lib/design";
import { parseEntry, pictureOf } from "@/lib/entries";
import { loadMedia } from "@/lib/pages";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Preview" };
export const instant = false;

export default async function PreviewEntry({ params, searchParams }) {
  await requirePageStaff();
  const { id } = await params;
  const { version } = await searchParams;
  const entry = await prisma.entry.findFirst({ where: { id, deletedAt: null } });
  if (!entry || !isCollection(entry.type)) notFound();
  let content = entry;
  if (typeof version === "string") {
    content = (await prisma.version.findFirst({ where: { id: version, entityType: "entry", entityId: id } }))?.data ?? notFound();
  }
  const data = parseEntry(entry.type, content.data);
  const [media, theme] = await Promise.all([loadMedia(pictureOf(data), { publicOnly: false }), getTheme()]);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <p className="bg-slate-900 px-4 py-2 text-white">
        {version ? "An earlier version" : "Preview of the draft"}. Private pictures show here but not to visitors.{" "}
        <Link href={`/admin/entries/${id}`} className="underline">Settings and history</Link>
      </p>
      <EntryPreview type={entry.type} title={content.title} data={data} picture={media.get(data.picture?.id)} />
    </>
  );
}
