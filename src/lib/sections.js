import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { mediaIds, parseSection, publishProblems, sharedIds } from "./blocks/data";
import { UserError } from "./errors";
import { getLiveMedia, loadMedia } from "./pages";
import { prisma } from "./prisma";
import { keepBeforeEditing, keepVersion } from "./versions";

/** Sections kept in one place and shown on many pages. Publishing one changes every page that uses it. */

const log = (tx, staffId, action, section, summary) => audit({ staffId, action, entityType: "section", entityId: section.id, summary }, tx);
const version = (section, staffId, label) => ({ entityType: "section", entityId: section.id, label, data: section.draft, staffId });
export const sectionHasChanges = (section) => JSON.stringify(section.draft) !== JSON.stringify(section.published);

async function sectionOrFail(id, db = prisma) {
  const section = await db.section.findFirst({ where: { id, deletedAt: null } });
  if (!section) throw new UserError("That shared section no longer exists.");
  return section;
}

/** Pages showing a section, live or in a draft. */
export function findSectionPages(id, db = prisma) {
  const like = `%"${id}"%`;
  return db.$queryRaw`
    select id, title, path from "Page" where "deletedAt" is null and (draft::text like ${like} or published::text like ${like}) order by path`;
}

export async function createSection({ name }, staffId) {
  return prisma.$transaction(async (tx) => {
    const section = await tx.section.create({ data: { name, draft: parseSection({ content: [] }) } });
    await log(tx, staffId, "create", section, `Created the shared section ${name}`);
    return section;
  });
}

export async function saveSectionDraft({ id, data, base }, staffId) {
  const draft = parseSection(data);
  return prisma.$transaction(async (tx) => {
    const before = await sectionOrFail(id, tx);
    const now = new Date();
    const { count } = await tx.section.updateMany({ where: { id, updatedAt: new Date(base), deletedAt: null }, data: { draft, updatedAt: now } });
    if (!count) throw new UserError("Someone else changed this section while you were editing. Reload to see their version.");
    if (await keepBeforeEditing(tx, version(before, staffId))) await log(tx, staffId, "update", before, `Edited the shared section ${before.name}`);
    return now.toISOString();
  });
}

export async function publishSection({ id }, staffId) {
  const section = await sectionOrFail(id);
  const data = parseSection(section.draft);
  const media = await prisma.media.findMany({ where: { id: { in: mediaIds(data.content) } } });
  const problems = publishProblems(data, new Map(media.map((m) => [m.id, m])));
  if (problems.length) throw new UserError(`Not published yet. ${problems.slice(0, 5).join(" ")}`);
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.section.updateMany({ where: { id, updatedAt: section.updatedAt, deletedAt: null }, data: { draft: data, published: data, updatedAt: now } });
    if (!count) throw new UserError("Someone changed this section just now. Reload and check it before publishing.");
    await keepVersion(tx, version({ id, draft: data }, staffId, "Published"));
    await log(tx, staffId, "publish", section, `Published the shared section ${section.name}`);
  });
  return now.toISOString();
}

export async function renameSection({ id, name }, staffId) {
  await prisma.$transaction(async (tx) => {
    const section = await sectionOrFail(id, tx);
    await tx.section.update({ where: { id }, data: { name } });
    await log(tx, staffId, "update", section, `Renamed the shared section ${section.name} to ${name}`);
  });
}

/** Brings an old version back as the draft. Pages do not change until someone publishes it. */
export async function restoreSection({ id, versionId }, staffId) {
  await prisma.$transaction(async (tx) => {
    const section = await sectionOrFail(id, tx);
    const old = await tx.version.findFirst({ where: { id: versionId, entityType: "section", entityId: id } });
    if (!old) throw new UserError("That version no longer exists.");
    await keepVersion(tx, version(section, staffId, "Before restoring"));
    await tx.section.update({ where: { id }, data: { draft: parseSection(old.data) } });
    await log(tx, staffId, "restore", section, `Restored an earlier version of the shared section ${section.name}`);
  });
}

export async function trashSection({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const section = await sectionOrFail(id, tx);
    const pages = await findSectionPages(id, tx);
    if (pages.length) throw new UserError(`It is still used on ${pages.map((p) => p.title).slice(0, 5).join(", ")}. Remove it there first, and publish.`);
    await tx.section.update({ where: { id }, data: { deletedAt: new Date(), published: null } });
    await log(tx, staffId, "trash", section, `Moved the shared section ${section.name} to the trash`);
  });
}

export async function untrashSection({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const section = await tx.section.findUnique({ where: { id } });
    if (!section?.deletedAt) throw new UserError("That section is not in the trash.");
    await tx.section.update({ where: { id }, data: { deletedAt: null } });
    await log(tx, staffId, "restore", section, `Took the shared section ${section.name} out of the trash, as a draft`);
  });
}

/** All sections, for the editor's list. Shows what visitors see, or the draft if it was never published. */
export async function getSectionsForEditor() {
  const rows = await prisma.section.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } });
  const sections = rows.map((s) => ({ id: s.id, name: s.name, live: Boolean(s.published), content: parseSection(s.published ?? s.draft).content }));
  return { sections, media: await loadMedia(sections.flatMap((s) => mediaIds(s.content)), { publicOnly: false }) };
}

// ---------- What visitors see ----------

async function getLiveSections(ids) {
  "use cache";
  cacheTag("sections");
  cacheLife("days");
  const rows = await prisma.section.findMany({ where: { id: { in: ids }, deletedAt: null } });
  return new Map(rows.filter((s) => s.published).map((s) => [s.id, parseSection(s.published).content]));
}

/** The shared sections and public files that a live page needs. */
export async function getLiveParts(content) {
  const ids = sharedIds(content);
  const sections = ids.length ? await getLiveSections(ids) : new Map();
  const media = await getLiveMedia([...new Set([content, ...sections.values()].flatMap(mediaIds))]);
  return { sections, media };
}
