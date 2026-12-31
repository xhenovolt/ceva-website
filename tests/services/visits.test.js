import { afterAll, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { dayAgo, recordVisit, visitReport, visitorsThisWeek } from "@/lib/visits/store";

// Uses addresses no visitor can open, and removes only those. The parts do not depend on each other.
const path = `/check-${crypto.randomUUID()}`;
const agent = "check phone";
afterAll(async () => { await prisma.visit.deleteMany({ where: { path: { startsWith: path } } }); await prisma.$disconnect(); });
const rowsOf = (part) => prisma.visit.findMany({ where: { path: { startsWith: `${path}/${part}` } }, orderBy: { createdAt: "asc" } });

it.concurrent("counts the same page once, and keeps no address", async () => {
  const visit = { path: `${path}/once`, address: "203.0.113.7", agent, device: "Phone", country: "UG", source: "Facebook" };
  await recordVisit(visit);
  await recordVisit(visit);
  const rows = await rowsOf("once");
  expect(rows).toHaveLength(1);
  expect(JSON.stringify(rows)).not.toMatch(/203\.0\.113|check phone/);
}, 100_000);

it.concurrent("joins the pages of someone who agrees, and knows them again", async () => {
  const cookie = crypto.randomUUID();
  const person = { address: "203.0.113.8", agent };
  await recordVisit({ ...person, path: `${path}/join/a` });
  await recordVisit({ ...person, path: `${path}/join/b`, cookie, fresh: true });
  const rows = await rowsOf("join");
  expect([rows.length, new Set(rows.map((r) => r.visitor)).size]).toEqual([2, 1]);
  await prisma.visit.updateMany({ where: { id: { in: rows.map((r) => r.id) } }, data: { day: dayAgo(1) } });
  await recordVisit({ ...person, path: `${path}/join/c`, cookie });
  expect((await rowsOf("join/c"))[0].returning).toBe(true);
}, 100_000);

it.concurrent.each([7, 30, 90, 365])("reports %i days, with robots apart", async (days) => {
  const row = { path: `${path}/report${days}`, visitor: `check-${days}`, day: dayAgo(3), device: "Phone", country: "UG", source: "Facebook" };
  await prisma.visit.createMany({ data: [row, { ...row, visitor: "robot", robot: `Check robot ${days}` }] });
  const report = await visitReport(days);
  expect(report.robots.map((r) => r.name)).toContain(`Check robot ${days}`);
  expect(report.steps.reduce((sum, s) => sum + s.views, 0)).toBeGreaterThanOrEqual(1);
  expect([report.devices, report.countries, report.sources].map((list) => list[0].visitors > 0)).toEqual([true, true, true]);
}, 100_000);

it.concurrent("counts this week for the dashboard", async () => {
  await prisma.visit.create({ data: { path: `${path}/week`, visitor: "check-week", day: dayAgo() } });
  const week = await visitorsThisWeek();
  expect(week.visitors).toBeGreaterThanOrEqual(1);
  expect(week.today).toBeGreaterThanOrEqual(1);
}, 100_000);
