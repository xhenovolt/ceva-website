import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const entries = await import("@/lib/entries");
const { getLivePage } = await import("@/lib/pages");

const mark = `zz-check-${randomUUID().slice(0, 8)}`;
let staff;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });
afterAll(async () => {
  const ids = (await prisma.entry.findMany({ where: { slug: { startsWith: mark } }, select: { id: true } })).map((e) => e.id);
  await prisma.version.deleteMany({ where: { entityId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await prisma.redirect.deleteMany({ where: { OR: [{ from: { contains: mark } }, { to: { contains: mark } }] } });
  await prisma.entry.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});

it.concurrent("publishes, corrects, moves, schedules and restores an entry", async () => {
  const { id, updatedAt } = await entries.createEntry({ type: "news", title: mark }, staff);
  await expect(entries.publishEntry({ id }, staff)).rejects.toThrow(/Date is empty/);
  const data = { date: "2027-01-05", summary: "Short", body: "<p>First</p>" };
  const save = (body, base) => entries.saveEntryDraft({ id, title: mark, data: { ...data, body }, base }, staff);
  await save("<p>First</p>", updatedAt.toISOString());
  await expect(save("<p>Stale</p>", updatedAt.toISOString())).rejects.toThrow(/Someone else changed/);
  const base = await entries.publishEntry({ id }, staff);
  await save("<p>Second</p>", base);
  expect((await entries.getLiveEntry("news", mark)).data.body).toBe("<p>First</p>");
  expect((await entries.getLiveEntries(["news"])).lists.news.some((c) => c.href === `/news/${mark}`)).toBe(true);

  await entries.saveEntryDetails({ id, slug: `${mark}-new`, seo: { title: "", description: "" } }, staff);
  expect(await entries.getLiveEntry("news", mark)).toBeNull();
  expect(await getLivePage(`/news/${mark}`)).toEqual({ redirect: `/news/${mark}-new`, permanent: true });

  await entries.unpublishEntry({ id }, staff);
  await entries.publishEntry({ id, publishAt: new Date(Date.now() + 3600_000) }, staff);
  expect(await entries.getLiveEntry("news", `${mark}-new`)).toBeNull();
  const version = await prisma.version.findFirstOrThrow({ where: { entityId: id, label: "Published" } });
  await entries.restoreEntry({ id, versionId: version.id }, staff);
  expect((await prisma.entry.findUnique({ where: { id } })).data.body).toBe("<p>First</p>");
  await entries.trashEntry({ id }, staff);
  await entries.untrashEntry({ id }, staff);
}, 110_000);

it.concurrent("gives a second entry its own address", async () => {
  const a = await entries.createEntry({ type: "event", title: `${mark} twin` }, staff);
  const b = await entries.createEntry({ type: "event", title: `${mark} twin` }, staff);
  expect([a.slug, b.slug]).toEqual([`${mark}-twin`, `${mark}-twin-2`]);
  expect(b.order).toBeGreaterThan(a.order);
}, 110_000);
