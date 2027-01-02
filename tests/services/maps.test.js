import { randomUUID } from "node:crypto";
import { afterAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const pages = await import("@/lib/pages");
const { listMaps, moveMap } = await import("@/lib/maps");
const path = `/zz-map-${randomUUID().slice(0, 8)}`;
let id;

afterAll(async () => {
  if (id) {
    await prisma.version.deleteMany({ where: { entityId: id } });
    await prisma.auditLog.deleteMany({ where: { entityType: "page", entityId: id } });
    await prisma.page.delete({ where: { id } });
  }
  await prisma.$disconnect();
});

// Uses a real record at a random address, and removes only what it made.
it("moves a map in the draft and on the live page, and keeps unpublished words private", async () => {
  const staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id;
  const spot = { lat: 0.6, lng: 33.4, zoom: 13, name: "Iganga", pin: true };
  const data = (heading) => ({ content: [{ type: "Hero", props: { id: "h", heading } }, { type: "Map", props: { id: "m", spot } }] });
  id = (await pages.createPage({ title: "Check map", path, data: data("Live words") }, staff)).id;
  const row = () => prisma.page.findUniqueOrThrow({ where: { id } });
  expect(await moveMap({ pageId: id, blockId: "m", spot: { ...spot, lat: 0.61 } }, staff)).toBe(false);
  expect((await row()).published).toBeNull();
  await pages.publishPage({ id }, staff);
  await pages.saveDraft({ id, data: data("Draft words"), base: (await row()).updatedAt.toISOString() }, staff);
  const next = { ...spot, lat: 0.65, lng: 33.5 };
  expect(await moveMap({ pageId: id, blockId: "m", spot: next }, staff)).toBe(true);
  const now = await row();
  expect([now.draft, now.published.data].map((d) => [d.content[0].props.heading, d.content[1].props.spot])).toEqual([["Draft words", next], ["Live words", next]]);
  expect((await listMaps()).find((map) => map.pageId === id)).toMatchObject({ blockId: "m", spot: next, live: true });
  await expect(moveMap({ pageId: id, blockId: "gone", spot: next }, staff)).rejects.toThrow(/no longer on the page/);
});
