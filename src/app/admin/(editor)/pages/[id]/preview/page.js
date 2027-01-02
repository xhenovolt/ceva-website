import Link from "next/link";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/blocks/site-page";
import { requirePageStaff } from "@/lib/admin/page";
import { mediaIds, parsePage } from "@/lib/blocks/data";
import { getTheme } from "@/lib/design";
import { loadMedia } from "@/lib/pages";
import { getEditorParts } from "@/lib/sections";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Preview" };
export const instant = false;

export default async function PreviewPage({ params, searchParams }) {
  await requirePageStaff();
  const { id } = await params;
  const { version } = await searchParams;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) notFound();
  let content = { title: page.title, data: page.draft };
  if (typeof version === "string") {
    content = (await prisma.version.findFirst({ where: { id: version, entityType: "page", entityId: id } }))?.data ?? notFound();
  }
  const data = parsePage(content.data);
  const [own, shared, theme] = await Promise.all([loadMedia(mediaIds(data.content), { publicOnly: false }), getEditorParts(), getTheme()]);
  return (
    <>
      <p className="bg-slate-900 px-4 py-2 text-white">
        {version ? "An earlier version" : "Preview of the draft"}. Private pictures show here but not to visitors.{" "}
        <Link href={`/admin/pages/${id}`} className="underline">Settings and history</Link>
      </p>
      <SitePage title={content.title} data={data} media={new Map([...shared.media, ...own])} sections={new Map(shared.sections.map((s) => [s.id, s.content]))} forms={new Map(shared.forms.map((f) => [f.id, f.form]))} entries={shared.entries} donations={shared.donations} campaign={shared.campaign} themeCss={theme.css} />
    </>
  );
}
