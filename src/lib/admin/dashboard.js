import "server-only";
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
    prisma.media.count({ where: { deletedAt: null, mimeType: { startsWith: "image/" }, OR: [{ alt: "" }, { consent: "UNCONFIRMED" }] } }),
  ]);
  return { pages, livePages, entries, liveEntries, files, filesToCheck };
}

export const recentPages = () => prisma.page.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, take: 5 });
