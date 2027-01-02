import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { entryTypes, formIds, hasBlock, mediaIds, parseSection, publishProblems, sharedIds } from "./blocks/data";
import { COLLECTIONS, filesOf } from "./collections";
import { getAnnouncement } from "./design";
import { getCheckedMethods, getLiveDonations } from "./donations";
import { buildLists, getLiveEntries } from "./entries";
import { UserError } from "./errors";
import { getFormsForEditor, getLiveForms } from "./forms/store";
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
  const forms = await prisma.form.findMany({ where: { id: { in: formIds(data.content) } }, select: { id: true, name: true, active: true } });
  const problems = publishProblems(data, new Map(media.map((m) => [m.id, m])), new Map(), new Map(forms.map((f) => [f.id, f])));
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

const entryFiles = (entries) => Object.values(entries.lists).flat().flatMap(filesOf).map((f) => f.id);

/** Everything the editor can place on a page. Sections show what visitors see, or the draft if never published. */
export async function getEditorParts() {
  const [rows, forms, entries, donations, campaign] = await Promise.all([
    prisma.section.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    getFormsForEditor(),
    buildLists(Object.keys(COLLECTIONS)),
    getCheckedMethods(),
    getAnnouncement(),
  ]);
  const sections = rows.map((s) => ({ id: s.id, name: s.name, live: Boolean(s.published), content: parseSection(s.published ?? s.draft).content }));
  const files = [...sections.flatMap((s) => mediaIds(s.content)), ...entryFiles(entries)];
  return { sections, forms, entries, donations, campaign, media: await loadMedia(files, { publicOnly: false }) };
}

// ---------- What visitors see ----------

async function getLiveSections(ids) {
  "use cache";
  cacheTag("sections");
  cacheLife("days");
  const rows = await prisma.section.findMany({ where: { id: { in: ids }, deletedAt: null } });
  return new Map(rows.filter((s) => s.published).map((s) => [s.id, parseSection(s.published).content]));
}

/** The shared sections, open forms, entries and public files that a live page needs. */
export async function getLiveParts(content) {
  const ids = sharedIds(content);
  const sections = ids.length ? await getLiveSections(ids) : new Map();
  const everything = [content, ...sections.values()];
  const types = [...new Set(everything.flatMap(entryTypes))].sort();
  const entries = types.length ? await getLiveEntries(types) : undefined;
  const [media, forms, donations, campaign] = await Promise.all([
    getLiveMedia([...new Set([...everything.flatMap(mediaIds), ...(entries ? entryFiles(entries) : [])])]),
    getLiveForms([...new Set(everything.flatMap(formIds))]),
    everything.some((part) => hasBlock(part, "Donate")) ? getLiveDonations() : [],
    everything.some((part) => hasBlock(part, "Campaign")) ? getAnnouncement() : null,
  ]);
  return { sections, media, forms, entries, donations, campaign };
}
