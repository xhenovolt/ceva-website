import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";

const KEEP_DAYS = 400;
const MOST_A_DAY = 300;
const format = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala", year: "numeric", month: "2-digit", day: "2-digit" });

/** A day in Uganda as 2027-01-31, counted back from today. */
export const dayAgo = (days = 0, now = Date.now()) => format.format(now - days * 86_400_000);

let today = null;

/** The key of today. The first visitor of a day makes it, and clears what is too old. */
async function keyOf(day) {
  if (today?.day === day) return today.key;
  const made = await prisma.visitKey.createMany({ data: [{ day, key: randomBytes(32).toString("hex") }], skipDuplicates: true });
  const { key } = await prisma.visitKey.findUniqueOrThrow({ where: { day } });
  if (made.count) {
    await prisma.visitKey.deleteMany({ where: { day: { lt: day } } });
    await prisma.visit.deleteMany({ where: { day: { lt: dayAgo(KEEP_DAYS) } } });
  }
  today = { day, key };
  return key;
}

const scramble = (...parts) => createHash("sha256").update(parts.join("\n")).digest("base64url").slice(0, 22);

/**
 * Counts one opened page. Without a cookie, someone is known only for the rest of that day.
 * `cookie` is the code of someone who agreed to be recognised, and `fresh` says that they just did.
 */
export async function recordVisit({ path, address, agent, robot, source, device, country, cookie, fresh }) {
  const day = dayAgo();
  const byDay = scramble(await keyOf(day), robot ?? address, robot ? "" : agent);
  const visitor = cookie ? scramble("cookie", cookie) : byDay;
  const recent = await prisma.visit.findMany({ where: { visitor, day }, orderBy: { createdAt: "desc" }, take: robot ? 5000 : MOST_A_DAY, select: { path: true, createdAt: true } });
  if (recent.length >= (robot ? 5000 : MOST_A_DAY)) return;
  // Loading a page again within ten seconds is the same visit.
  if (!robot && recent.some((v) => v.path === path && Date.now() - v.createdAt < 10_000)) return;
  // Pages opened today before agreeing belong to the same person.
  if (fresh) await prisma.visit.updateMany({ where: { visitor: byDay, day }, data: { visitor } });
  const returning = Boolean(cookie) && !fresh && Boolean(await prisma.visit.findFirst({ where: { visitor, day: { lt: day } }, select: { id: true } }));
  await prisma.visit.create({ data: { day, path, visitor, returning, robot, source, device, country } });
}

export const newCookie = () => randomUUID();

/** The periods staff can look at, and how finely the chart divides them. */
export const STEPS = { 7: "day", 30: "day", 90: "week", 365: "month" };

const start = { day: (d) => d, week: (d) => { const at = new Date(`${d}T00:00:00Z`); at.setUTCDate(at.getUTCDate() - ((at.getUTCDay() + 6) % 7)); return at.toISOString().slice(0, 10); }, month: (d) => `${d.slice(0, 7)}-01` };

/** Every step of the chart, also those when nobody came. */
export function fillSteps(rows, days, step, now = Date.now()) {
  const found = new Map(rows.map((row) => [row.at, row]));
  const all = [...new Set(Array.from({ length: days }, (_, i) => start[step](dayAgo(days - 1 - i, now))))];
  return all.map((at) => ({ at, visitors: found.get(at)?.visitors ?? 0, views: found.get(at)?.views ?? 0 }));
}

/** Everything the visitors page shows for the last `days` days, today included. */
export async function visitReport(days) {
  const from = dayAgo(days - 1), before = dayAgo(2 * days - 1);
  const step = STEPS[days];
  const at = Prisma.raw(step === "day" ? "day" : `to_char(date_trunc('${step}', day::date), 'YYYY-MM-DD')`);
  const top = (column, more = Prisma.empty) => prisma.$queryRaw`
    select ${Prisma.raw(column)} as name, count(distinct visitor)::int as visitors, count(*)::int as views
    from "Visit" where robot is null and day >= ${from} ${more} group by 1 order by 2 desc, 3 desc limit 10`;
  const [[totals], [earlier], steps, pages, sources, devices, countries, robots] = await Promise.all([
    prisma.$queryRaw`select count(distinct visitor)::int as visitors, count(*)::int as views, count(distinct visitor) filter (where "returning")::int as "returning", count(distinct visitor) filter (where day = ${dayAgo()})::int as today from "Visit" where robot is null and day >= ${from}`,
    prisma.$queryRaw`select count(distinct visitor)::int as visitors, count(*)::int as views from "Visit" where robot is null and day >= ${before} and day < ${from}`,
    prisma.$queryRaw`select ${at} as at, count(distinct visitor)::int as visitors, count(*)::int as views from "Visit" where robot is null and day >= ${from} group by 1`,
    top("path"), top("source", Prisma.sql`and source is not null`), top("device"), top("country", Prisma.sql`and country is not null`),
    prisma.$queryRaw`select robot as name, count(*)::int as views from "Visit" where robot is not null and day >= ${from} group by 1 order by 2 desc limit 20`,
  ]);
  return { totals, earlier, step, steps: fillSteps(steps, days, step), pages, sources, devices, countries, robots };
}

/** For the home screen: the last seven days beside the seven before, each of the last fourteen days, and the pages people open most. */
export async function visitsLately() {
  const from = dayAgo(13), week = dayAgo(6);
  const [[totals], days, pages] = await Promise.all([
    prisma.$queryRaw`select count(distinct visitor) filter (where day >= ${week})::int as visitors, count(distinct visitor) filter (where day < ${week})::int as before, count(distinct visitor) filter (where day = ${dayAgo()})::int as today from "Visit" where robot is null and day >= ${from}`,
    prisma.$queryRaw`select day as at, count(distinct visitor)::int as visitors, count(*)::int as views from "Visit" where robot is null and day >= ${from} group by 1`,
    prisma.$queryRaw`select path as name, count(distinct visitor)::int as visitors from "Visit" where robot is null and day >= ${week} group by 1 order by 2 desc, 1 limit 5`,
  ]);
  return { ...totals, days: fillSteps(days, 14, "day"), pages };
}
