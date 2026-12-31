import { listLiveAddresses } from "@/lib/sitemap";
import { siteUrl } from "@/lib/site-url";

/** Every live page and entry. Drafts and scheduled pages are left out until they go live. */
export default async function sitemap() {
  const base = siteUrl();
  return (await listLiveAddresses()).map(({ path, changed }) => ({ url: `${base}${path}`, lastModified: changed }));
}
