import { MAKER } from "@/lib/maker";
import { NAME } from "@/lib/sharing";
import { siteUrl } from "@/lib/site-url";

/** Written by hand, because Next's own robots file cannot hold notes. */
export function GET() {
  const lines = [
    `# ${NAME}`,
    `# Website designed and built by ${MAKER.name}: ${MAKER.url}`,
    "",
    "User-Agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "",
    `Sitemap: ${siteUrl()}/sitemap.xml`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
