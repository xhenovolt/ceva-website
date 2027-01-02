import "server-only";
import { COLLECTIONS, isCollection } from "../collections";
import { mediaUrl } from "../media/rules";
import { can } from "../permissions";
import { prisma } from "../prisma";

const EACH = 6;
/** Gives %, _ and the backslash no special meaning in a search. Prisma does not do this by itself. */
const exact = (text) => text.replace(/[\\%_]/g, "\\$&");
export const likely = (text) => `%${exact(text)}%`;
/** Words inside stored content, where quotes and backslashes are written with a backslash. */
const inside = (text) => likely(JSON.stringify(text).slice(1, -1));

/** Pages, news and other entries, photos, and the words written on any page. */
export async function findAnything(typed, role) {
  const q = typed.trim();
  const mayEdit = can(role, "content.draft");
  const has = { contains: exact(q), mode: "insensitive" };
  const [pages, entries, files, wordsInPages, wordsInEntries] = await Promise.all([
    prisma.page.findMany({ where: { deletedAt: null, OR: [{ title: has }, { path: has }] }, orderBy: { path: "asc" }, take: EACH, select: { id: true, title: true, path: true } }),
    prisma.entry.findMany({ where: { deletedAt: null, title: has }, orderBy: { updatedAt: "desc" }, take: EACH, select: { id: true, title: true, type: true } }),
    prisma.media.findMany({ where: { deletedAt: null, OR: [{ filename: has }, { alt: has }, { caption: has }] }, orderBy: { createdAt: "desc" }, take: EACH, select: { id: true, alt: true, filename: true, mimeType: true, updatedAt: true } }),
    q.length < 3 ? [] : prisma.$queryRaw`select id, title, path from "Page" where "deletedAt" is null and draft::text ilike ${inside(q)} order by path limit ${EACH * 2}`,
    q.length < 3 ? [] : prisma.$queryRaw`select id, title, type from "Entry" where "deletedAt" is null and data::text ilike ${inside(q)} order by "updatedAt" desc limit ${EACH * 2}`,
  ]);
  const pageRow = (p) => ({ href: `/admin/pages/${p.id}${mayEdit ? "/edit" : ""}`, label: p.title, note: p.path, icon: "pages" });
  const entryRow = (e) => ({ href: `/admin/entries/${e.id}${mayEdit ? "/edit" : ""}`, label: e.title, note: isCollection(e.type) ? COLLECTIONS[e.type].label : "", icon: "entries" });
  const named = new Set([...pages, ...entries].map((row) => row.id));
  const other = (rows) => rows.filter((row) => !named.has(row.id));
  return [
    { title: "Pages", rows: pages.map(pageRow) },
    { title: "News, events and more", rows: entries.map(entryRow) },
    { title: "Where these words are written", rows: [...other(wordsInPages).map(pageRow), ...other(wordsInEntries).map(entryRow)].slice(0, EACH) },
    { title: "Photos and files", rows: files.map((f) => ({ href: `/admin/media/${f.id}`, label: f.alt || f.filename, note: f.filename, icon: "media", picture: f.mimeType === "application/pdf" ? null : mediaUrl(f.id, { w: 320, ratio: "1x1", v: f.updatedAt.getTime() }) })) },
  ].filter((group) => group.rows.length);
}
