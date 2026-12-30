import Link from "next/link";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/blocks/site-page";
import { requirePageStaff } from "@/lib/admin/page";
import { mediaIds, parseSection } from "@/lib/blocks/data";
import { getTheme } from "@/lib/design";
import { getFormsForEditor } from "@/lib/forms/store";
import { loadMedia } from "@/lib/pages";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Preview" };
export const instant = false;

export default async function PreviewSection({ params, searchParams }) {
  await requirePageStaff();
  const { id } = await params;
  const { version } = await searchParams;
  const section = await prisma.section.findFirst({ where: { id, deletedAt: null } });
  if (!section) notFound();
  let draft = section.draft;
  if (typeof version === "string") {
    draft = (await prisma.version.findFirst({ where: { id: version, entityType: "section", entityId: id } }))?.data ?? notFound();
  }
  const data = parseSection(draft);
  const [media, theme, forms] = await Promise.all([loadMedia(mediaIds(data.content), { publicOnly: false }), getTheme(), getFormsForEditor()]);
  return (
    <>
      <p className="bg-slate-900 px-4 py-2 text-white">
        {version ? "An earlier version" : "Preview of the draft"}. Private pictures show here but not to visitors.{" "}
        <Link href={`/admin/sections/${id}`} className="underline">Settings and history</Link>
      </p>
      <SitePage title={section.name} data={data} media={media} forms={new Map(forms.map((f) => [f.id, f.form]))} themeCss={theme.css} />
    </>
  );
}
