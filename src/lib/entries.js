import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { objectSchema, valueProblems } from "./blocks/data";
import { toBox } from "./brand";
import { COLLECTIONS, entryPath, filesOf, isCollection, slugify, toCard } from "./collections";
import { UserError } from "./errors";
import { hasChanges as pageHasChanges, isLive } from "./pages";
import { prisma } from "./prisma";
import { keepBeforeEditing, keepVersion } from "./versions";

/** News, events, stories and the rest. As with pages, visitors only ever see the published copy. */

const schemas = {};
export function parseEntry(type, data) {
  if (!isCollection(type)) throw new UserError("That kind of entry does not exist.");
  return (schemas[type] ??= objectSchema(COLLECTIONS[type].fields)).parse(data ?? {});
}

const contentOf = (entry) => ({ title: entry.title, seo: entry.seo, data: entry.data });
export const entryHasChanges = (entry) => pageHasChanges({ ...entry, draft: entry.data });
export const fileIds = (data) => filesOf(data).map((f) => f.id);
const log = (tx, staffId, action, entry, summary) => audit({ staffId, action, entityType: "entry", entityId: entry.id, summary }, tx);
const version = (entry, staffId, label) => ({ entityType: "entry", entityId: entry.id, label, data: contentOf(entry), staffId });

async function entryOrFail(id, db = prisma) {
  const entry = await db.entry.findFirst({ where: { id, deletedAt: null } });
  if (!entry) throw new UserError("That entry no longer exists.");
  return entry;
}

export async function createEntry({ type, title }, staffId) {
  const data = parseEntry(type);
  const base = slugify(title);
  return prisma.$transaction(async (tx) => {
    const taken = new Set((await tx.entry.findMany({ where: { type, slug: { startsWith: base } }, select: { slug: true } })).map((e) => e.slug));
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const { _max } = await tx.entry.aggregate({ where: { type }, _max: { order: true } });
    const entry = await tx.entry.create({ data: { type, title, slug, data, order: (_max.order ?? 0) + 1 } });
    await log(tx, staffId, "create", entry, `Created ${title} under ${COLLECTIONS[type].label}`);
    return entry;
  });
}

/** Saves the draft. `base` is the time of the copy being edited, so nobody silently overwrites someone else. */
export async function saveEntryDraft({ id, title, data, base }, staffId) {
  return prisma.$transaction(async (tx) => {
    const before = await entryOrFail(id, tx);
    const now = new Date();
    const { count } = await tx.entry.updateMany({
      where: { id, updatedAt: new Date(base), deletedAt: null }, data: { title, data: parseEntry(before.type, data), updatedAt: now },
    });
    if (!count) throw new UserError("Someone else changed this while you were editing. Reload to see their version.");
    if (await keepBeforeEditing(tx, version(before, staffId))) await log(tx, staffId, "update", before, `Edited ${before.title}`);
    return now.toISOString();
  });
}

/** Changes the address and search details. The old address of an entry that was live leads to the new one. */
export async function saveEntryDetails({ id, slug, seo }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await entryOrFail(id, tx);
    const moved = slug !== entry.slug;
    if (moved && (await tx.entry.findUnique({ where: { type_slug: { type: entry.type, slug } } }))) throw new UserError("Another entry, or one in the trash, already uses that address.");
    await tx.entry.update({ where: { id }, data: { slug, seo } });
    const [from, to] = [entryPath(entry.type, entry.slug), entryPath(entry.type, slug)];
    if (moved && to) {
      await tx.redirect.deleteMany({ where: { from: to } });
      if (entry.publishedAt) {
        await tx.redirect.updateMany({ where: { to: from }, data: { to } });
        await tx.redirect.upsert({ where: { from }, create: { from, to, automatic: true }, update: { to } });
      }
    }
    await log(tx, staffId, "update", entry, moved ? `Moved ${entry.title} to ${to ?? slug}` : `Changed the details of ${entry.title}`);
  });
}

export async function publishEntry({ id, publishAt = null }, staffId) {
  const entry = await entryOrFail(id);
  const { fields, check } = COLLECTIONS[entry.type];
  const data = parseEntry(entry.type, entry.data);
  const media = await prisma.media.findMany({ where: { id: { in: fileIds(data) } } });
  const problems = [...valueProblems(data, fields, new Map(media.map((m) => [m.id, m]))), check?.(data)].filter(Boolean);
  if (problems.length) throw new UserError(`Not published yet. ${problems.slice(0, 5).join(" ")}`);
  const now = new Date();
  if (publishAt && publishAt <= now) throw new UserError("Choose a time in the future.");
  if (publishAt && isLive(entry)) throw new UserError("This is already live, so it cannot be scheduled. Publish it now, or take it off the website first.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.entry.updateMany({
      where: { id, updatedAt: entry.updatedAt, deletedAt: null },
      data: {
        data, published: { ...contentOf(entry), data }, status: publishAt ? "SCHEDULED" : "PUBLISHED", publishAt,
        // Correcting a live entry later does not make it new again.
        publishedAt: publishAt ?? (isLive(entry) ? entry.publishedAt : now), updatedAt: now,
      },
    });
    if (!count) throw new UserError("Someone changed this just now. Reload and check it before publishing.");
    await keepVersion(tx, version(entry, staffId, publishAt ? "Scheduled" : "Published"));
    await log(tx, staffId, publishAt ? "schedule" : "publish", entry, `${publishAt ? "Scheduled" : "Published"} ${entry.title}`);
  });
  return now.toISOString();
}

export async function unpublishEntry({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await entryOrFail(id, tx);
    await tx.entry.update({ where: { id }, data: { status: "DRAFT", published: null, publishAt: null } });
    await log(tx, staffId, "unpublish", entry, `Took ${entry.title} off the website`);
  });
}

export async function restoreEntry({ id, versionId }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await entryOrFail(id, tx);
    const old = await tx.version.findFirst({ where: { id: versionId, entityType: "entry", entityId: id } });
    if (!old) throw new UserError("That version no longer exists.");
    await keepVersion(tx, version(entry, staffId, "Before restoring"));
    await tx.entry.update({ where: { id }, data: { title: old.data.title, seo: old.data.seo, data: parseEntry(entry.type, old.data.data) } });
    await log(tx, staffId, "restore", entry, `Restored an earlier version of ${entry.title}`);
  });
}

export async function trashEntry({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await entryOrFail(id, tx);
    await tx.entry.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT", published: null, publishAt: null } });
    await log(tx, staffId, "trash", entry, `Moved ${entry.title} to the trash`);
  });
}

export async function untrashEntry({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await tx.entry.findUnique({ where: { id } });
    if (!entry?.deletedAt) throw new UserError("That entry is not in the trash.");
    await tx.entry.update({ where: { id }, data: { deletedAt: null } });
    await log(tx, staffId, "restore", entry, `Took ${entry.title} out of the trash, as a draft`);
  });
}

/** Moves a person one place up or down. Lists on the website follow at once. */
export async function moveEntry({ id, by }, staffId) {
  await prisma.$transaction(async (tx) => {
    const entry = await entryOrFail(id, tx);
    const all = await tx.entry.findMany({ where: { type: entry.type, deletedAt: null }, orderBy: [{ order: "asc" }, { createdAt: "asc" }], select: { id: true, order: true } });
    const from = all.findIndex((e) => e.id === id);
    if (!all[from + by]) return;
    all.splice(from + by, 0, ...all.splice(from, 1));
    // The time of the last edit stays as it was, so an open editor is not disturbed.
    for (const [i, e] of all.entries()) if (e.order !== i + 1) await tx.$executeRaw`update "Entry" set "order" = ${i + 1} where id = ${e.id}`;
    await log(tx, staffId, "update", entry, `Moved ${entry.title} ${by < 0 ? "up" : "down"}`);
  });
}

// ---------- What visitors see ----------

const MOST = 1000;
const published = (entry) => ({ slug: entry.slug, title: entry.published.title, seo: entry.published.seo, data: parseEntry(entry.type, entry.published.data) });

/** Every live entry of these kinds, as lists show them, and Uganda's time to compare dates with. */
export async function buildLists(types, onWaiting) {
  const rows = await prisma.entry.findMany({ where: { type: { in: types }, status: { not: "DRAFT" }, deletedAt: null }, orderBy: { publishedAt: "desc" }, take: MOST });
  const now = new Date();
  const live = rows.filter((row) => isLive(row, now));
  if (live.length < rows.length) onWaiting?.();
  return {
    now: toBox(now.toISOString()),
    lists: Object.fromEntries(types.map((type) => [type, live.filter((row) => row.type === type).map((row) =>
      toCard(type, { ...published(row), order: row.order, publishedAt: row.publishedAt.toISOString() }))])),
  };
}

export async function getLiveEntries(types) {
  "use cache";
  cacheTag("entries");
  let waiting = false;
  const lists = await buildLists(types, () => { waiting = true; });
  // Look again soon when something is scheduled, and often enough for events to pass.
  cacheLife(waiting ? "minutes" : "hours");
  return lists;
}

export async function getLiveEntry(type, slug) {
  "use cache";
  cacheTag("entries");
  const entry = await prisma.entry.findUnique({ where: { type_slug: { type, slug } } });
  if (!entry || !isLive(entry)) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("days");
  return { type, publishedAt: entry.publishedAt.toISOString(), ...published(entry) };
}
