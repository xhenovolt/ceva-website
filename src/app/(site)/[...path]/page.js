import { notFound, permanentRedirect, redirect } from "next/navigation";
import { EntryView } from "@/components/blocks/entry-view";
import { SitePage } from "@/components/blocks/site-page";
import { COLLECTIONS, readEntryPath } from "@/lib/collections";
import { fileIds, getLiveEntry } from "@/lib/entries";
import { getLiveMedia, getLivePage, getLivePaths } from "@/lib/pages";
import { getLiveParts } from "@/lib/sections";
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

async function find(params) {
  const path = `/${(await params).path.map(decodeURIComponent).join("/")}`;
  // Anything that could not be a page or an old address never reaches the database.
  if (!/^\/[\w./-]{1,200}$/.test(path)) return null;
  const address = readEntryPath(path);
  // An entry that moved is found among the redirects, like a page.
  return (address && (await getLiveEntry(address.type, address.slug))) ?? getLivePage(path);
}

export async function generateMetadata({ params }) {
  const page = await find(params);
  if (!page?.data) return {};
  return { title: page.seo.title || `${page.title} | CEVA`, description: page.seo.description || page.data.summary || undefined, alternates: { canonical: `${siteUrl()}/${(await params).path.join("/")}` } };
}

export default async function PublicPage({ params }) {
  const page = await find(params);
  if (!page) notFound();
  if (page.redirect) (page.permanent ? permanentRedirect : redirect)(page.redirect);
  if (page.type) {
    const [media, list] = await Promise.all([getLiveMedia(fileIds(page.data)), getLivePage(COLLECTIONS[page.type].base)]);
    return <EntryView {...page} media={media} list={list?.data && COLLECTIONS[page.type].base} />;
  }
  return <SitePage title={page.title} data={page.data} {...await getLiveParts(page.data.content)} />;
}
