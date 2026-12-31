import { randomUUID } from "node:crypto";
import { afterAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "https://ceva-website.vercel.app", host: "ceva-website.vercel.app" }) }));
const donations = await import("@/lib/donations");
const { confirmPassword } = await import("@/lib/auth/password");

const mark = `zz-check-${randomUUID().slice(0, 8)}`;
const made = [];
afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { entityId: { in: made } } });
  await prisma.donationMethod.deleteMany({ where: { id: { in: made } } });
  await prisma.rateLimit.deleteMany({ where: { key: `password:${mark}` } });
  await prisma.$disconnect();
});

// Never puts test details on the website, even for a moment. That part is in tests/unit.
it.concurrent("adds, edits and deletes hidden details", async () => {
  const staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id;
  const method = { kind: "bank", label: mark, details: { bank: "Test", branch: "", accountName: "Test", accountNumber: "00000", currency: "UGX", swift: "" } };
  const { id } = await donations.saveMethod(method, staff);
  made.push(id);
  const row = (await donations.listMethods()).find((m) => m.id === id);
  expect(row).toMatchObject({ shown: false, checkedAt: null });
  const edit = { ...method, id, details: { ...method.details, accountNumber: "11111" } };
  await donations.saveMethod({ ...edit, base: row.base }, staff);
  await expect(donations.saveMethod({ ...method, id, base: row.base }, staff)).rejects.toThrow(/Someone else/);
  expect((await donations.getCheckedMethods()).some((m) => m.id === id)).toBe(false);
  await donations.deleteMethod({ id }, staff);
  expect(await prisma.auditLog.count({ where: { entityId: id } })).toBe(3);
});

it.concurrent("Neon refuses a password without a sign-in, and tries are counted", async () => {
  for (let i = 0; i < 5; i += 1) await expect(confirmPassword("not-a-password", mark)).rejects.toThrow(/sign in again/);
  await expect(confirmPassword("not-a-password", mark)).rejects.toThrow(/Too many/);
});
