import { notFound, permanentRedirect, redirect } from "next/navigation";
import { EntryView } from "@/components/blocks/entry-view";
import { Facts } from "@/components/blocks/facts";
import { SitePage } from "@/components/blocks/site-page";
import { shownPictures } from "@/lib/blocks/data";
import { COLLECTIONS } from "@/lib/collections";
import { fileIds } from "@/lib/entries";
import { findLive } from "@/lib/live";
import { getLiveMedia, getLivePage, getLivePaths } from "@/lib/pages";
import { getLiveParts } from "@/lib/sections";
import { breadcrumbs, entryFacts, headFor } from "@/lib/sharing";
import { siteUrl } from "@/lib/site-url";

// The whole page is made before the answer is sent and then kept, so missing and moved
// pages get a real 404 or redirect. Publishing refreshes it through its cache tags.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  const paths = await getLivePaths();
  // Next.js needs at least one. On an empty database this is simply a 404.
  return (paths.length ? paths : ["/about"]).map((path) => ({ path: path.slice(1).split("/") }));
}

const pathOf = async (params) => `/${(await params).path.map(decodeURIComponent).join("/")}`;

/** The files a page shows that visitors may see, in order. */
async function filesFor(page) {
  const ids = page.type ? fileIds(page.data) : shownPictures(page.data.content);
  const media = await getLiveMedia(ids);
  return { media, files: ids.map((id) => media.get(id)) };
}

/** The live pages above this one, such as "What we do" above "Advocacy". */
async function parentsOf(path) {
  const parts = path.split("/").slice(1, -1);
  const above = await Promise.all(parts.map(async (_part, i) => {
    const parent = `/${parts.slice(0, i + 1).join("/")}`;
    const page = await getLivePage(parent);
    return page?.data && { title: page.title, path: parent };
  }));
  return above.filter(Boolean);
}

export async function generateMetadata({ params }) {
  const path = await pathOf(params);
  const page = await findLive(path);
  if (!page?.data) return {};
  return headFor({ base: siteUrl(), path, page, files: (await filesFor(page)).files });
}

export default async function PublicPage({ params }) {
  const path = await pathOf(params);
  const page = await findLive(path);
  if (!page) notFound();
  if (page.redirect) (page.permanent ? permanentRedirect : redirect)(page.redirect);
  const base = siteUrl();
  const parents = await parentsOf(path);
  const crumbs = breadcrumbs({ base, path, title: page.title, parents });
  if (page.type) {
    const { media, files } = await filesFor(page);
    return (
      <>
        <Facts items={[crumbs, entryFacts({ base, path, page, files })]} />
        <EntryView {...page} media={media} list={parents.length > 0 && COLLECTIONS[page.type].base} />
      </>
    );
  }
  return (
    <>
      <Facts items={[crumbs]} />
      <SitePage title={page.title} data={page.data} {...await getLiveParts(page.data.content)} />
    </>
  );
}
