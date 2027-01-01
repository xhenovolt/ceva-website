import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const { findLive } = await import("@/lib/live");
const redirects = await import("@/lib/redirects");

const mark = `zz-check-${randomUUID().slice(0, 8)}`;
const [a, b, c] = ["a.html", "b", "c"].map((end) => `/${mark}-${end}`);
const save = (from, to, more) => redirects.saveRedirect({ from, to, lasting: true, ...more }, staff);
const row = (from) => prisma.redirect.findUnique({ where: { from } });
let staff;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });
afterAll(async () => {
  await prisma.redirect.deleteMany({ where: { from: { startsWith: `/${mark}` } } });
  await prisma.auditLog.deleteMany({ where: { entityType: "redirect", summary: { contains: mark } } });
  await prisma.$disconnect();
});

it("sends old addresses to live pages, without chains or dead ends", async () => {
  await save(a.toUpperCase(), "/about");
  expect(await findLive(a.toUpperCase())).toEqual({ redirect: "/about", permanent: true });
  await expect(save(a, "/contact")).rejects.toThrow(/already leads to \/about/);
  await expect(save(b, `/${mark}-nothing`)).rejects.toThrow(/Nothing is live/);
  await expect(save("/about", "/contact")).rejects.toThrow(/is a live page/);

  await save(b, a, { lasting: false });
  expect(await findLive(b)).toEqual({ redirect: "/about", permanent: false });
  await save(a, "https://example.org/", { id: (await row(a)).id });
  expect((await findLive(a)).redirect).toBe("https://example.org/");

  // A row that leads to c goes straight to where c is sent, and never to itself.
  await prisma.redirect.update({ where: { from: b }, data: { to: c } });
  await expect(save(c, b)).rejects.toThrow(/lead to each other/);
  expect((await redirects.listRedirects(mark)).find((r) => r.from === b).lost).toBe(true);
  await save(c, "/contact");
  expect((await row(b)).to).toBe("/contact");

  await redirects.deleteRedirect({ id: (await row(a)).id }, staff);
  expect(await findLive(a)).toBeNull();
  expect(await redirects.listOldAddresses()).toContainEqual({ from: "/about_us.html", to: "/about" });
}, 100_000);
