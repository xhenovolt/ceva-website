import { notFound, permanentRedirect, redirect } from "next/navigation";
import { SitePage } from "@/components/blocks/site-page";
import { mediaIds } from "@/lib/blocks/data";
import { getLiveMedia, getLivePage, getLivePaths, getThemeCss } from "@/lib/pages";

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
  return /^\/[\w./-]{1,200}$/.test(path) ? getLivePage(path) : null;
}

export async function generateMetadata({ params }) {
  const page = await find(params);
  if (!page?.data) return {};
  return { title: page.seo.title || `${page.title} | CEVA`, description: page.seo.description || undefined };
}

export default async function PublicPage({ params }) {
  const page = await find(params);
  if (!page) notFound();
  if (page.redirect) (page.permanent ? permanentRedirect : redirect)(page.redirect);
  const [media, themeCss] = await Promise.all([getLiveMedia(mediaIds(page.data.content)), getThemeCss()]);
  return <SitePage title={page.title} data={page.data} media={media} themeCss={themeCss} />;
}
