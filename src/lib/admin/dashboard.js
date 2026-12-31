import "server-only";
import { parsePage, showsEntries } from "../blocks/data";
import { toBox } from "../brand";
import { prisma } from "../prisma";

const WEEK = 7 * 24 * 60 * 60;
export const WEEKS = 12;

/** Puts counts per week in order, oldest first, with a zero for quiet weeks. */
export function fillWeeks(rows, now = Date.now()) {
  const found = new Map(rows.map((r) => [r.ago, r.count]));
  return Array.from({ length: WEEKS }, (_, i) => {
    const ago = WEEKS - 1 - i;
    return { start: new Date(now - (ago + 1) * WEEK * 1000), count: found.get(ago) ?? 0 };
  });
}

/** Messages from visitors in each of the last twelve weeks. Spam and trash are left out. */
export async function messagesByWeek() {
  const now = Date.now();
  const seconds = now / 1000;
  const rows = await prisma.$queryRaw`
    select floor((${seconds}::float8 - extract(epoch from "createdAt")::float8) / ${WEEK}::float8)::int as ago, count(*)::int as count
    from "Submission" where "deletedAt" is null and not spam and "createdAt" > ${new Date(now - WEEKS * WEEK * 1000)} group by 1`;
  return fillWeeks(rows, now);
}

const live = () => ({ OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", publishAt: { lte: new Date() } }] });

export async function getCounts() {
  const [pages, livePages, entries, liveEntries, files, filesToCheck] = await Promise.all([
    prisma.page.count({ where: { deletedAt: null } }),
    prisma.page.count({ where: { deletedAt: null, ...live() } }),
    prisma.entry.count({ where: { deletedAt: null } }),
    prisma.entry.count({ where: { deletedAt: null, ...live() } }),
    prisma.media.count({ where: { deletedAt: null } }),
    prisma.media.count({ where: { deletedAt: null, mimeType: { not: "application/pdf" }, OR: [{ alt: "" }, { consent: "UNCONFIRMED" }] } }),
  ]);
  return { pages, livePages, entries, liveEntries, files, filesToCheck };
}

/** Events that are still to come, soonest first, whether they are live or not. Those without a date come last. */
export async function comingEvents(take = 5) {
  const now = toBox(new Date().toISOString());
  const events = await prisma.entry.findMany({ where: { type: "event", deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 500 });
  return events.filter(({ data }) => !data.starts || (data.ends || data.starts) >= now)
    .sort((a, b) => (a.data.starts || "9").localeCompare(b.data.starts || "9")).slice(0, take);
}

export const latestPictures = () => prisma.media.findMany({
  where: { deletedAt: null, mimeType: { startsWith: "image/" } }, orderBy: { createdAt: "desc" }, take: 8,
  select: { id: true, alt: true, filename: true, updatedAt: true },
});

/** Live pages with a list of this kind of entry. */
export async function pagesShowing(type) {
  const pages = await prisma.page.findMany({ where: { deletedAt: null, ...live() }, orderBy: { path: "asc" }, select: { id: true, title: true, path: true, published: true } });
  return pages.filter((page) => page.published && showsEntries(parsePage(page.published.data).content, type));
}

export const recentPages = () => prisma.page.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 5 });
