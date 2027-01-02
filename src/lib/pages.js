import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { formIds, mediaIds, parsePage, publishProblems, sharedIds } from "./blocks/data";
import { readEntryPath } from "./collections";
import { UserError } from "./errors";
import { isPublic, isLinked } from "./media/rules";
import { leadOldAddress } from "./old-addresses";
import { prisma } from "./prisma";
import { keepBeforeEditing, keepVersion as addVersion } from "./versions";

/** Addresses the website itself needs. */
const RESERVED = /^\/(admin|api|media|share|_next)(\/|$)/;
const PATH = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;

export function checkPath(path) {
  if (!PATH.test(path) || path.length > 200) throw new UserError("Use an address like /about/our-team, with small letters, numbers and dashes.");
  if (RESERVED.test(path)) throw new UserError("That address is used by the website itself. Please choose another.");
  if (readEntryPath(path)) throw new UserError("Addresses like that belong to single entries, such as news. Please choose another.");
  return path;
}

/** What goes live, and what a version keeps. */
const contentOf = (page) => ({ title: page.title, seo: page.seo, data: page.draft });
export const hasChanges = (page) => JSON.stringify(contentOf(page)) !== JSON.stringify(page.published && { title: page.published.title, seo: page.published.seo, data: page.published.data });
export const isLive = (page, now = new Date()) => Boolean(page.published) && !page.deletedAt
  && (page.status === "PUBLISHED" || (page.status === "SCHEDULED" && page.publishAt <= now));

async function pageOrFail(id, db = prisma) {
  const page = await db.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) throw new UserError("That page no longer exists.");
  return page;
}

const log = (tx, staffId, action, page, summary) => audit({ staffId, action, entityType: "page", entityId: page.id, summary }, tx);
const keepVersion = (tx, page, staffId, label) =>
  addVersion(tx, { entityType: "page", entityId: page.id, label, staffId, data: contentOf(page) });

/** Files by id, with only the details a page needs. */
export async function loadMedia(ids, { publicOnly }) {
  const files = await prisma.media.findMany({ where: { id: { in: ids }, deletedAt: null } });
  return new Map(files.filter((m) => !publicOnly || isPublic(m)).map((m) => [m.id, {
    id: m.id, alt: m.alt, filename: m.filename, width: m.width, height: m.height, focalX: m.focalX, focalY: m.focalY, v: m.updatedAt.getTime(), linked: isLinked(m), hasCover: m.hasCover,
  }]));
}

export async function createPage({ title, path, data }, staffId) {
  checkPath(path);
  if (await prisma.page.findUnique({ where: { path } })) throw new UserError("Another page, or one in the trash, already uses that address.");
  return prisma.$transaction(async (tx) => {
    const page = await tx.page.create({ data: { title, path, draft: parsePage(data ?? { content: [] }) } });
    await log(tx, staffId, "create", page, `Created the page ${title}`);
    return page;
  });
}

/**
 * Saves the draft. `base` is the time of the copy being edited, so two people
 * cannot silently overwrite each other.
 */
export async function saveDraft({ id, data, base }, staffId) {
  const draft = parsePage(data);
  return prisma.$transaction(async (tx) => {
    const before = await pageOrFail(id, tx);
    const now = new Date();
    const { count } = await tx.page.updateMany({ where: { id, updatedAt: new Date(base), deletedAt: null }, data: { draft, updatedAt: now } });
    if (!count) throw new UserError("Someone else changed this page while you were editing. Reload to see their version.");
    if (await keepBeforeEditing(tx, { entityType: "page", entityId: id, staffId, data: contentOf(before) })) {
      await log(tx, staffId, "update", before, `Edited the page ${before.title}`);
    }
    return now.toISOString();
  });
}

/** Changes the name, address and search details. A live page's old address forwards to the new one. */
export async function savePageDetails({ id, title, path, seo }, staffId) {
  checkPath(path);
  return prisma.$transaction(async (tx) => {
    const page = await pageOrFail(id, tx);
    const moved = path !== page.path;
    if (moved && (await tx.page.findUnique({ where: { path } }))) throw new UserError("Another page, or one in the trash, already uses that address.");
    await tx.page.update({ where: { id }, data: { title, path, seo } });
    await tx.redirect.deleteMany({ where: { from: path } });
    if (moved && page.publishedAt) {
      await tx.redirect.updateMany({ where: { to: page.path }, data: { to: path } });
      await tx.redirect.upsert({
        where: { from: page.path }, create: { from: page.path, to: path, automatic: true }, update: { to: path },
      });
    }
    await log(tx, staffId, "update", page, moved ? `Moved the page ${title} from ${page.path} to ${path}` : `Changed the details of ${title}`);
  });
}

/** Puts the current draft live now, or at `publishAt`. */
export async function publishPage({ id, publishAt = null }, staffId) {
  const page = await pageOrFail(id);
  const data = parsePage(page.draft);
  const media = await prisma.media.findMany({ where: { id: { in: mediaIds(data.content) } } });
  const sections = await prisma.section.findMany({ where: { id: { in: sharedIds(data.content) }, deletedAt: null } });
  const forms = await prisma.form.findMany({ where: { id: { in: formIds(data.content) } }, select: { id: true, name: true, active: true } });
  const byId = (rows) => new Map(rows.map((row) => [row.id, row]));
  const problems = publishProblems(data, byId(media), byId(sections), byId(forms));
  if (problems.length) {
    throw new UserError(`Not published yet. ${problems.slice(0, 5).join(" ")}${problems.length > 5 ? ` And ${problems.length - 5} more.` : ""}`);
  }
  const now = new Date();
  if (publishAt && publishAt <= now) throw new UserError("Choose a time in the future.");
  if (publishAt && isLive(page)) throw new UserError("This page is already live, so it cannot be scheduled. Publish it now, or unpublish it first.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.page.updateMany({
      where: { id, updatedAt: page.updatedAt },
      data: { published: { ...contentOf(page), data }, draft: data, status: publishAt ? "SCHEDULED" : "PUBLISHED", publishAt, publishedAt: publishAt ?? now, updatedAt: now },
    });
    if (!count) throw new UserError("Someone changed this page just now. Reload and check it before publishing.");
    await keepVersion(tx, page, staffId, publishAt ? "Scheduled" : "Published");
    await log(tx, staffId, publishAt ? "schedule" : "publish", page, `${publishAt ? "Scheduled" : "Published"} the page ${page.title}`);
  });
  return now.toISOString();
}

export async function unpublishPage({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const page = await pageOrFail(id, tx);
    await tx.page.update({ where: { id }, data: { status: "DRAFT", published: null, publishAt: null } });
    await log(tx, staffId, "unpublish", page, `Took the page ${page.title} off the website`);
  });
}

/** Brings an old version back as the draft. The live page does not change until someone publishes. */
export async function restoreVersion({ id, versionId }, staffId) {
  await prisma.$transaction(async (tx) => {
    const page = await pageOrFail(id, tx);
    const version = await tx.version.findFirst({ where: { id: versionId, entityType: "page", entityId: id } });
    if (!version) throw new UserError("That version no longer exists.");
    await keepVersion(tx, page, staffId, "Before restoring");
    await tx.page.update({ where: { id }, data: { title: version.data.title, seo: version.data.seo, draft: parsePage(version.data.data) } });
    await log(tx, staffId, "restore", page, `Restored an earlier version of ${page.title}`);
  });
}

export async function duplicatePage({ id }, staffId) {
  const page = await pageOrFail(id);
  const base = page.path === "/" ? "/home" : page.path;
  for (let n = 1; n < 50; n++) {
    const path = `${base}-copy${n > 1 ? `-${n}` : ""}`;
    if (!(await prisma.page.findUnique({ where: { path } }))) return createPage({ title: `${page.title} (copy)`, path, data: page.draft }, staffId);
  }
  throw new UserError("There are too many copies of this page already.");
}

export async function trashPage({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const page = await pageOrFail(id, tx);
    await tx.page.update({ where: { id }, data: { deletedAt: new Date(), status: "DRAFT", published: null, publishAt: null } });
    await log(tx, staffId, "trash", page, `Moved the page ${page.title} to the trash`);
  });
}

export async function untrashPage({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const page = await tx.page.findUnique({ where: { id } });
    if (!page?.deletedAt) throw new UserError("That page is not in the trash.");
    await tx.page.update({ where: { id }, data: { deletedAt: null } });
    await log(tx, staffId, "restore", page, `Took the page ${page.title} out of the trash, as a draft`);
  });
}

// ---------- What visitors see ----------

/** The live copy of a page, or where its old address now leads, or null. */
export async function getLivePage(path) {
  "use cache";
  cacheTag("pages");
  const page = await prisma.page.findUnique({ where: { path } });
  if (page && isLive(page)) {
    cacheLife("days");
    return { title: page.published.title, seo: page.published.seo, data: parsePage(page.published.data) };
  }
  // A page may be waiting for its time, so look again soon.
  cacheLife("minutes");
  const redirect = await prisma.redirect.findUnique({ where: { from: path.toLowerCase() } });
  if (redirect) return { redirect: redirect.to, permanent: redirect.permanent };
  return leadOldAddress(path, getLivePage);
}

/** Addresses to prepare when the website is built. The home page has its own route. */
export async function getLivePaths() {
  const pages = await prisma.page.findMany({ where: { status: "PUBLISHED", deletedAt: null, path: { not: "/" } }, select: { path: true } });
  return pages.map((page) => page.path);
}

/** Public files only. Kept separate so that withdrawing consent refreshes every page at once. */
export async function getLiveMedia(ids) {
  "use cache";
  cacheTag("media");
  cacheLife("hours");
  return loadMedia(ids, { publicOnly: true });
}

/** Takes away the staff note about missing content. The words of the page are not touched. */
export async function clearReminder({ kind, id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const table = kind === "page" ? tx.page : tx.entry;
    const found = await table.findUnique({ where: { id }, select: { title: true, note: true, updatedAt: true } });
    if (!found) throw new UserError("It is no longer there.");
    if (!found.note) return;
    // The time of the last change stays the same, so that an editor that is open elsewhere can still save.
    await table.update({ where: { id }, data: { note: null, updatedAt: found.updatedAt } });
    await audit({ staffId, action: "update", entityType: kind, entityId: id, summary: `Removed the reminder on ${found.title}: ${found.note.slice(0, 200)}` }, tx);
  });
}
