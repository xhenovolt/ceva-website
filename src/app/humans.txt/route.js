import { MAKER } from "@/lib/maker";
import { NAME } from "@/lib/sharing";
import { siteUrl } from "@/lib/site-url";

/** See humanstxt.org: a plain note on who made a website. */
export function GET() {
  const text = `/* TEAM */\nDesign and development: ${MAKER.name}\nSite: ${MAKER.url}\n\n/* SITE */\nOwner: ${NAME}\nAddress: ${siteUrl()}\n`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
