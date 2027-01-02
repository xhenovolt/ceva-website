import "server-only";
import { parsePage, showsEntries } from "../blocks/data";
import { announcementNow, toBox } from "../brand";
import { recentDonationChanges } from "../donations";
import { entryHasChanges } from "../entries";
import { countNew } from "../forms/store";
import { mediaUrl } from "../media/rules";
import { hasChanges, isLive } from "../pages";
import { can } from "../permissions";
import { prisma } from "../prisma";
import { visitsLately } from "../visits/store";
import { picturePlaces } from "../blocks/pictures";
import { whatWaits } from "./todo";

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

const MISSING = [["phone", "phone number"], ["whatsapp", "WhatsApp number"], ["address", "office address"], ["officeHours", "office hours"]];

/** A picture that stands for a page: the first one on it that is a file in the library, or the cover of its first video. */
export function coverOf(content, files) {
  for (const section of picturePlaces(content)) {
    if (section.hidden) continue;
    for (const spot of section.spots) {
      const file = spot.value?.id && files.get(spot.value.id);
      if (file?.mimeType.startsWith("image/")) return mediaUrl(file.id, { w: 640, ratio: "16x9", v: file.updatedAt.getTime() });
    }
  }
  return null;
}

/** All pages with what a list of them shows. */
export async function listPages() {
  const [pages, media] = await Promise.all([
    prisma.page.findMany({ where: { deletedAt: null }, orderBy: { path: "asc" } }),
    prisma.media.findMany({ where: { deletedAt: null, mimeType: { startsWith: "image/" } }, select: { id: true, mimeType: true, updatedAt: true } }),
  ]);
  const files = new Map(media.map((file) => [file.id, file]));
  return pages.map((page) => ({
    id: page.id, title: page.title, path: page.path, note: page.note, updatedAt: page.updatedAt.getTime(),
    live: isLive(page), changed: hasChanges(page), scheduled: page.status === "SCHEDULED", cover: coverOf(parsePage(page.draft).content, files),
  }));
}

/** Everything the home screen shows to this person. Each part is left out when their role does not include it. */
export async function getHome(role) {
  const may = (action) => can(role, action);
  const [settings, campaign, logs, waiting, giving, pages, entries, events, pictures, toCheck, weeks, visits] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "site" } }),
    prisma.setting.findUnique({ where: { key: "announcement" } }),
    may("audit.view") ? prisma.auditLog.findMany({ take: 7, orderBy: { createdAt: "desc" }, include: { staff: { select: { name: true } } } }) : [],
    may("inbox.manage") ? countNew() : 0,
    may("donation.manage") ? recentDonationChanges() : [],
    listPages(),
    prisma.entry.count({ where: { deletedAt: null, ...live() } }),
    comingEvents(),
    latestPictures(),
    prisma.media.count({ where: { deletedAt: null, mimeType: { not: "application/pdf" }, OR: [{ alt: "" }, { consent: "UNCONFIRMED" }] } }),
    may("inbox.manage") ? messagesByWeek() : null,
    visitsLately(),
  ]);
  const edit = may("content.draft");
  const at = (page) => ({ title: page.title, href: `/admin/pages/${page.id}${edit ? "/edit" : ""}` });
  const todo = whatWaits({
    waiting,
    campaign: may("content.publish") ? campaign?.value : null,
    changed: may("content.publish") ? pages.filter((p) => p.live && p.changed).map(at) : null,
    drafts: edit ? pages.filter((p) => !p.live && !p.scheduled).map(at) : null,
    photos: may("media.upload") ? toCheck : 0,
    missing: may("settings.manage") ? MISSING.filter(([key]) => !settings?.value?.[key]).map(([, words]) => words) : null,
  });
  return {
    waiting, todo, logs, giving, pages, entries, pictures, weeks, visits,
    events: events.map((e) => ({ id: e.id, title: e.title, starts: e.data.starts, place: e.data.place, live: isLive(e), changed: entryHasChanges(e), scheduled: e.status === "SCHEDULED" })),
    campaign: announcementNow(campaign?.value).show ? campaign.value : null,
  };
}
