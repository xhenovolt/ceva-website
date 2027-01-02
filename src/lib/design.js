import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { announcementNow, brandSchema } from "./brand";
import { UserError } from "./errors";
import { DEFAULT_MENUS, linkToPages, menuSchemas, resolveMenus } from "./menu";
import { iconUrl } from "./media/rules";
import { loadMedia } from "./pages";
import { prisma } from "./prisma";
import { siteSettingsSchema } from "./settings";
import { deepOf, PRESETS, themeSchema, themeToCss } from "./theme";

export const STALE = "Someone else published a change while you were working. Reload to see it, then make your change again.";
const KEEP_VERSIONS = 50;

const liveTheme = (row) => themeSchema.safeParse(row?.tokens).data ?? PRESETS.ceva.tokens;
const menuOr = (location, value) => menuSchemas[location].safeParse(value).data ?? DEFAULT_MENUS[location];
const stamp = (row) => row?.updatedAt.toISOString() ?? null;

export async function keepPublished(tx, entityType, entityId, data, staffId) {
  await tx.version.create({ data: { entityType, entityId, label: "Published", data, authorId: staffId } });
  const old = await tx.version.findMany({ where: { entityType, entityId }, orderBy: { createdAt: "desc" }, skip: KEEP_VERSIONS, select: { id: true } });
  if (old.length) await tx.version.deleteMany({ where: { id: { in: old.map((v) => v.id) } } });
}

/** Everything published before, newest first, with who did it. */
export async function getHistory(entityType, entityId, read) {
  const versions = await prisma.version.findMany({ where: { entityType, entityId }, orderBy: { createdAt: "desc" }, take: 20 });
  const people = await prisma.staff.findMany({ where: { id: { in: versions.map((v) => v.authorId).filter(Boolean) } }, select: { id: true, name: true } });
  const names = new Map(people.map((p) => [p.id, p.name]));
  const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });
  // A copy from before a change of format is left out rather than half loaded.
  return versions.map((v) => ({ id: v.id, when: time.format(v.createdAt), who: names.get(v.authorId) ?? "", data: read(v.data) })).filter((v) => v.data);
}

// ---------- Theme ----------

/** What the theme studio opens with. `slot` is only for the checks, which must not touch the live look. */
export async function getThemeWork(slot = "live") {
  const [row, saved, history] = await Promise.all([
    prisma.theme.findUnique({ where: { seedKey: slot } }),
    prisma.theme.findMany({ where: { seedKey: null }, orderBy: { name: "asc" }, select: { id: true, name: true, tokens: true } }),
    getHistory("theme", slot, (data) => themeSchema.safeParse(data).data),
  ]);
  return { tokens: liveTheme(row), base: stamp(row), saved: saved.flatMap((s) => { const tokens = themeSchema.safeParse(s.tokens).data; return tokens ? [{ ...s, tokens }] : []; }), history };
}

/** Puts a look on the website. `base` is the copy the person started from. */
export async function publishTheme({ tokens, base }, staffId, slot = "live") {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const before = await tx.theme.findUnique({ where: { seedKey: slot } });
    if (stamp(before) !== base) throw new UserError(STALE);
    if (before) {
      const { count } = await tx.theme.updateMany({ where: { id: before.id, updatedAt: before.updatedAt }, data: { tokens, updatedAt: now } });
      if (!count) throw new UserError(STALE);
    } else {
      await tx.theme.create({ data: { name: "On the website", seedKey: slot, active: slot === "live", tokens, updatedAt: now } });
    }
    await keepPublished(tx, "theme", slot, tokens, staffId);
    await audit({ staffId, action: "publish", entityType: "theme", entityId: slot, summary: "Changed the look of the website" }, tx);
    return now.toISOString();
  });
}

/** Keeps a look to use later. Saving under the same name replaces it. */
export async function saveLook({ name, tokens }, staffId) {
  return prisma.$transaction(async (tx) => {
    const same = await tx.theme.findFirst({ where: { seedKey: null, name: { equals: name, mode: "insensitive" } } });
    const look = same
      ? await tx.theme.update({ where: { id: same.id }, data: { name, tokens } })
      : await tx.theme.create({ data: { name, tokens } });
    await audit({ staffId, action: same ? "update" : "create", entityType: "theme", entityId: look.id, summary: `Saved the look ${name}`, ...(same && { detail: { before: same.tokens } }) }, tx);
    return { look: { id: look.id, name, tokens }, replaced: Boolean(same) };
  });
}

export async function deleteLook({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const look = await tx.theme.findFirst({ where: { id, seedKey: null } });
    if (!look) throw new UserError("That look no longer exists.");
    await tx.theme.delete({ where: { id } });
    await audit({ staffId, action: "delete", entityType: "theme", entityId: id, summary: `Deleted the saved look ${look.name}`, detail: { before: look.tokens } }, tx);
  });
}

// ---------- Menus ----------

const allPages = (db = prisma) => db.page.findMany({ where: { deletedAt: null }, select: { id: true, title: true, path: true }, orderBy: { path: "asc" } });
const livePages = () => prisma.page.findMany({
  where: { deletedAt: null, OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", publishAt: { lte: new Date() } }] }, select: { id: true, path: true },
});

/** What the menu screen opens with. */
export async function getMenuWork() {
  const [rows, pages, live, headerHistory, footerHistory] = await Promise.all([
    prisma.menu.findMany({ where: { location: { in: ["header", "footer"] } } }),
    allPages(),
    livePages(),
    getHistory("menu", "header", (data) => menuSchemas.header.safeParse(data).data),
    getHistory("menu", "footer", (data) => menuSchemas.footer.safeParse(data).data),
  ]);
  const liveIds = new Set(live.map((page) => page.id));
  const work = (location, history) => {
    const row = rows.find((r) => r.location === location);
    return { menu: linkToPages(menuOr(location, row?.items), pages), base: stamp(row), history };
  };
  return { header: work("header", headerHistory), footer: work("footer", footerHistory), pages: pages.map((p) => ({ ...p, live: liveIds.has(p.id) })) };
}

export async function publishMenu({ location, menu, base }, staffId, slot = location) {
  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const pages = await allPages(tx);
    const items = linkToPages(menu, pages);
    const known = new Set(pages.map((page) => page.id));
    const lost = [...items.items.flatMap((item) => item.items ?? [item]), items.button].find((item) => item?.page && !known.has(item.page));
    if (lost) throw new UserError(`The page behind “${lost.label}” was removed. Choose another page, or remove the link.`);
    const before = await tx.menu.findUnique({ where: { location: slot } });
    if (stamp(before) !== base) throw new UserError(STALE);
    if (before) {
      const { count } = await tx.menu.updateMany({ where: { id: before.id, updatedAt: before.updatedAt }, data: { items, updatedAt: now } });
      if (!count) throw new UserError(STALE);
    } else {
      await tx.menu.create({ data: { location: slot, items, updatedAt: now } });
    }
    await keepPublished(tx, "menu", slot, items, staffId);
    await audit({ staffId, action: "publish", entityType: "menu", entityId: slot, summary: `Changed the ${location} menu` }, tx);
    return now.toISOString();
  });
}

// ---------- Logo, icon and announcement ----------

export async function saveSetting(key, value, summary, staffId) {
  await prisma.$transaction(async (tx) => {
    const before = await tx.setting.findUnique({ where: { key } });
    await tx.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
    await audit({ staffId, action: "update", entityType: "settings", entityId: key, summary, detail: { before: before?.value ?? null, after: value } }, tx);
  });
}

async function readBrand(options) {
  const saved = await prisma.setting.findUnique({ where: { key: "brand" } });
  const { logo, icon, showName } = brandSchema.safeParse(saved?.value ?? {}).data ?? brandSchema.parse({});
  const files = await loadMedia([logo?.id, icon?.id].filter(Boolean), options);
  // Without a picture there must always be a name.
  return { logo: files.get(logo?.id) ?? null, icon: files.get(icon?.id) ?? null, showName: showName || !files.get(logo?.id) };
}

export const getBrandWork = () => readBrand({ publicOnly: false });

// ---------- What visitors see ----------

export async function getBrand() {
  "use cache";
  cacheTag("brand", "media");
  cacheLife("hours");
  const { icon, ...brand } = await readBrand({ publicOnly: true });
  return { ...brand, iconHref: icon && iconUrl(icon) };
}

export async function getAnnouncement() {
  "use cache";
  cacheTag("announcement", "media");
  const saved = (await prisma.setting.findUnique({ where: { key: "announcement" } }))?.value;
  const { show, changes } = announcementNow(saved);
  // Look again soon only while it is waiting to start or end.
  cacheLife(changes ? "minutes" : "days");
  if (!show) return null;
  const { on: _on, from: _from, until: _until, picture, where = "both", again = "visit", currency = "UGX", ...rest } = saved;
  const files = picture ? await loadMedia([picture], { publicOnly: true }) : new Map();
  return { ...rest, where, again, currency, picture: files.get(picture) ?? null };
}

/** The menus, and the contact details in the footer. */
export async function getSiteFrame() {
  "use cache";
  cacheTag("pages", "settings", "menu");
  cacheLife("hours");
  const [pages, redirects, rows, saved] = await Promise.all([
    livePages(),
    prisma.redirect.findMany({ select: { from: true, to: true } }),
    prisma.menu.findMany({ where: { location: { in: ["header", "footer"] } } }),
    prisma.setting.findUnique({ where: { key: "site" } }),
  ]);
  const menu = (location) => menuOr(location, rows.find((r) => r.location === location)?.items);
  return {
    menu: resolveMenus({ header: menu("header"), footer: menu("footer") }, pages, redirects),
    settings: siteSettingsSchema.safeParse(saved?.value ?? {}).data ?? {},
    privacy: pages.some((page) => page.path === "/privacy"),
    donate: pages.some((page) => page.path === "/donate"),
  };
}

export async function getTheme() {
  "use cache";
  cacheTag("theme");
  cacheLife("days");
  const tokens = liveTheme(await prisma.theme.findUnique({ where: { seedKey: "live" } }));
  return { css: themeToCss(tokens), header: tokens.header, footer: tokens.footer, deep: deepOf(tokens.mode === "dark" ? tokens.dark : tokens.colors) };
}
