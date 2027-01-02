import { notFound } from "next/navigation";
import { Facts } from "@/components/blocks/facts";
import { SitePage } from "@/components/blocks/site-page";
import { shownPictures } from "@/lib/blocks/data";
import { getBrand, getSiteFrame } from "@/lib/design";
import { getLiveMedia, getLivePage } from "@/lib/pages";
import { getLiveParts } from "@/lib/sections";
import { headFor, organisation, website } from "@/lib/sharing";
import { siteUrl } from "@/lib/site-url";

export async function generateMetadata() {
  const page = await getLivePage("/");
  if (!page?.data) return {};
  const ids = shownPictures(page.data.content);
  const media = await getLiveMedia(ids);
  return headFor({ base: siteUrl(), path: "/", page, files: ids.map((id) => media.get(id)) });
}

export default async function HomePage() {
  const page = await getLivePage("/");
  if (!page?.data) notFound();
  const [parts, { settings }, { logo }] = await Promise.all([getLiveParts(page.data.content), getSiteFrame(), getBrand()]);
  return (
    <>
      <Facts items={[organisation({ base: siteUrl(), settings, logo }), website(siteUrl())]} />
      <SitePage title={page.title} data={page.data} {...parts} />
    </>
  );
}
