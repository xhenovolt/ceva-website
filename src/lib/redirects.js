import "server-only";
import { audit } from "./audit";
import { entryPath, readEntryPath } from "./collections";
import { UserError } from "./errors";
import { isPublic } from "./media/rules";
import { leadOldAddress, OLD_ADDRESSES } from "./old-addresses";
import { isLive } from "./pages";
import { prisma } from "./prisma";
import { readFrom, readTo } from "./redirect-rules";

/** Which of these addresses show a page, an entry or a public file right now. */
async function liveAmong(paths, db = prisma) {
  const spots = paths.map(readEntryPath).filter(Boolean);
  const files = paths.map((path) => path.match(/^\/media\/([\w-]+)$/)?.[1]).filter(Boolean);
  const [pages, entries, media] = await Promise.all([
    db.page.findMany({ where: { path: { in: paths } } }),
    spots.length ? db.entry.findMany({ where: { OR: spots } }) : [],
    files.length ? db.media.findMany({ where: { id: { in: files } } }) : [],
  ]);
  const now = new Date();
  return new Set([
    ...pages.filter((page) => isLive(page, now)).map((page) => page.path),
    ...entries.filter((entry) => isLive(entry, now)).map((entry) => entryPath(entry.type, entry.slug)),
    ...media.filter(isPublic).map((file) => `/media/${file.id}`),
  ]);
}

/** Adds a redirect, or changes the one with this `id`. */
export async function saveRedirect({ id, from: oldTyped, to: newTyped, lasting }, staffId) {
  const from = readFrom(oldTyped);
  let to = readTo(newTyped);
  await prisma.$transaction(async (tx) => {
    const before = id ? await tx.redirect.findUnique({ where: { id } }) : null;
    if (id && !before) throw new UserError("That redirect no longer exists.");
    const same = await tx.redirect.findUnique({ where: { from } });
    if (same && same.id !== id) throw new UserError(`${from} already leads to ${same.to}. Press Change next to it in the list.`);
    const live = await liveAmong([from, to], tx);
    if (live.has(from)) throw new UserError(`${from} is a live page, so visitors see that page. Change its address, or take it off the website first.`);
    if (to.startsWith("/") && !live.has(to)) {
      // An address that itself moved: go straight to where it leads, so nobody is sent on twice.
      const next = await tx.redirect.findUnique({ where: { from: to.toLowerCase() } });
      if (next) to = next.to;
      if (to === from) throw new UserError("Those two addresses would lead to each other.");
      if (to.startsWith("/") && !(await liveAmong([to], tx)).has(to)) throw new UserError(`Nothing is live at ${to}. Publish that page first, or check the spelling.`);
    }
    const data = { from, to, permanent: lasting, automatic: false };
    const saved = id ? await tx.redirect.update({ where: { id }, data }) : await tx.redirect.create({ data });
    // Older redirects to this address go straight to the new place. One that would then lead to itself is not needed.
    await tx.redirect.deleteMany({ where: { from: to, to: from } });
    await tx.redirect.updateMany({ where: { to: from }, data: { to } });
    await audit({ staffId, action: id ? "update" : "create", entityType: "redirect", entityId: saved.id, summary: `${id ? "Changed the redirect" : "Sent"} ${from} to ${to}`, ...(before && { detail: { from: before.from, to: before.to } }) }, tx);
  });
  return { from, to };
}

export async function deleteRedirect({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const row = await tx.redirect.findUnique({ where: { id } });
    if (!row) throw new UserError("That redirect no longer exists.");
    await tx.redirect.delete({ where: { id } });
    await audit({ staffId, action: "delete", entityType: "redirect", entityId: id, summary: `Removed the redirect from ${row.from} to ${row.to}` }, tx);
  });
}

export const findRedirect = (id) => prisma.redirect.findUnique({ where: { id } });

/** The newest redirects, each with what is wrong with it, if anything. */
export async function listRedirects(search) {
  const words = { contains: search, mode: "insensitive" };
  const rows = await prisma.redirect.findMany({ where: search ? { OR: [{ from: words }, { to: words }] } : {}, orderBy: { updatedAt: "desc" }, take: 200 });
  const live = await liveAmong(rows.flatMap((row) => [row.from, row.to]));
  return rows.map((row) => ({ ...row, hidden: live.has(row.from), lost: row.to.startsWith("/") && !live.has(row.to) }));
}

/** Where the addresses of the old website lead, apart from those staff have since chosen themselves. */
export async function listOldAddresses() {
  const taken = new Set((await prisma.redirect.findMany({ where: { from: { in: OLD_ADDRESSES } }, select: { from: true } })).map((row) => row.from));
  const find = async (path) => ((await liveAmong([path])).has(path) ? {} : null);
  return Promise.all(OLD_ADDRESSES.filter((from) => !taken.has(from)).map(async (from) => ({ from, to: (await leadOldAddress(from, find)).redirect })));
}
