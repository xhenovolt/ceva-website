import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { DEFAULT_MENUS } from "@/lib/menu";
import { prisma } from "@/lib/prisma";
import { PRESETS } from "@/lib/theme";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const design = await import("@/lib/design");

// Uses a slot of its own, so the website's real look and menus are never touched.
const slot = `zz-check-${randomUUID().slice(0, 8)}`;
const made = [slot];
let staff;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });
afterAll(async () => {
  await prisma.version.deleteMany({ where: { entityId: slot } });
  await prisma.auditLog.deleteMany({ where: { entityId: { in: made } } });
  await prisma.menu.deleteMany({ where: { location: slot } });
  await prisma.theme.deleteMany({ where: { OR: [{ seedKey: slot }, { name: slot }] } });
  await prisma.$disconnect();
});

it.concurrent("publishes a theme, keeps history and refuses stale work", async () => {
  const { ceva, field } = PRESETS;
  const first = await design.publishTheme({ tokens: ceva.tokens, base: null }, staff, slot);
  await expect(design.publishTheme({ tokens: field.tokens, base: null }, staff, slot)).rejects.toThrow(/Someone else/);
  await design.publishTheme({ tokens: field.tokens, base: first }, staff, slot);
  const work = await design.getThemeWork(slot);
  expect(work.tokens).toEqual(field.tokens);
  expect(work.history.map((v) => v.data)).toEqual([field.tokens, ceva.tokens]);
  expect(work.history[0].who).toBeTruthy();
});

it.concurrent("saves, replaces and deletes a look", async () => {
  const { look } = await design.saveLook({ name: slot, tokens: PRESETS.ceva.tokens }, staff);
  made.push(look.id);
  const again = await design.saveLook({ name: slot.toUpperCase(), tokens: PRESETS.field.tokens }, staff);
  expect(again).toMatchObject({ replaced: true, look: { id: look.id } });
  await design.deleteLook({ id: look.id }, staff);
  await expect(design.deleteLook({ id: look.id }, staff)).rejects.toThrow(/no longer exists/);
});

it.concurrent("publishes a menu tied to real pages", async () => {
  const send = (menu, base) => design.publishMenu({ location: "header", menu, base }, staff, slot);
  const base = await send(DEFAULT_MENUS.header, null);
  const { items } = await prisma.menu.findUniqueOrThrow({ where: { location: slot } });
  expect(items.items[0]).toMatchObject({ label: "About", href: "" });
  expect(items.items[0].page).toBeTruthy();
  await expect(send(DEFAULT_MENUS.header, null)).rejects.toThrow(/Someone else/);
  await expect(send({ ...DEFAULT_MENUS.header, items: [{ label: "Gone", page: "no-such-page", href: "" }] }, base)).rejects.toThrow(/“Gone” was removed/);
  expect(await design.getHistory("menu", slot, (d) => d)).toHaveLength(1);
});
