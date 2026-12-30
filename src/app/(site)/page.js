import { notFound } from "next/navigation";
import { SitePage } from "@/components/blocks/site-page";
import { mediaIds } from "@/lib/blocks/data";
import { getLiveMedia, getLivePage } from "@/lib/pages";

export async function generateMetadata() {
  const page = await getLivePage("/");
  if (!page?.data) return {};
  return { title: page.seo.title || page.title, description: page.seo.description || undefined };
}

export default async function HomePage() {
  const page = await getLivePage("/");
  if (!page?.data) notFound();
  return <SitePage title={page.title} data={page.data} media={await getLiveMedia(mediaIds(page.data.content))} />;
}
