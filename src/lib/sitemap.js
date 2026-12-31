import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { COLLECTIONS, entryPath } from "./collections";
import { isLive } from "./pages";
import { prisma } from "./prisma";

const withPage = Object.keys(COLLECTIONS).filter((type) => COLLECTIONS[type].base);
const shown = { status: { not: "DRAFT" }, deletedAt: null };
const facts = { status: true, published: true, publishAt: true, publishedAt: true, deletedAt: true };

/** The address of every live page and entry, and when each last went live. */
export async function listLiveAddresses() {
  "use cache";
  cacheTag("pages", "entries");
  const [pages, entries] = await Promise.all([
    prisma.page.findMany({ where: shown, select: { path: true, ...facts }, orderBy: { path: "asc" } }),
    prisma.entry.findMany({ where: { ...shown, type: { in: withPage } }, select: { type: true, slug: true, ...facts }, orderBy: { publishedAt: "desc" }, take: 20_000 }),
  ]);
  const all = [...pages, ...entries];
  const now = new Date();
  const live = all.filter((row) => isLive(row, now));
  // Look again soon when something is waiting for its time.
  cacheLife(live.length < all.length ? "minutes" : "days");
  return live.map((row) => ({ path: row.path ?? entryPath(row.type, row.slug), changed: row.publishedAt }));
}
