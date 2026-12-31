import { notFound } from "next/navigation";
import { SitePage } from "@/components/blocks/site-page";
import { getLivePage } from "@/lib/pages";
import { getLiveParts } from "@/lib/sections";
import { siteUrl } from "@/lib/site-url";

export async function generateMetadata() {
  const page = await getLivePage("/");
  if (!page?.data) return {};
  return { title: page.seo.title || page.title, description: page.seo.description || undefined, alternates: { canonical: siteUrl() } };
}

export default async function HomePage() {
  const page = await getLivePage("/");
  if (!page?.data) notFound();
  return <SitePage title={page.title} data={page.data} {...await getLiveParts(page.data.content)} />;
}
