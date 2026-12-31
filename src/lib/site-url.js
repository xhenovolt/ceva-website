import "server-only";

/**
 * The website's own address, for search engines. Vercel supplies the name of the
 * production domain by itself, so this follows when cevacdo.org moves there.
 */
export function siteUrl() {
  return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "cevacdo.org"}`;
}
