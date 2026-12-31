import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const forms = await import("@/lib/forms/store");
const { STARTERS } = await import("@/lib/forms/rules");
const { messagesByWeek } = await import("@/lib/admin/dashboard");

const mark = `zz-check-${randomUUID().slice(0, 8)}`;
let staff;
let id;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });
afterAll(async () => {
  if (id) {
    const messages = await prisma.submission.findMany({ where: { formId: id }, select: { id: true } });
    const erased = await prisma.auditLog.findMany({ where: { entityType: "submission", entityId: { in: [...seen, ...messages.map((m) => m.id)] } }, select: { id: true } });
    await prisma.auditLog.deleteMany({ where: { OR: [{ entityId: id }, { id: { in: erased.map((e) => e.id) } }] } });
    await prisma.version.deleteMany({ where: { entityId: id } });
    await prisma.form.deleteMany({ where: { id } });
  }
  await prisma.rateLimit.deleteMany({ where: { key: { in: [forms.limitKey(mark), forms.limitKey(`${mark}-b`)] } } });
  await prisma.$disconnect();
});
const seen = [];

it("takes a message from a visitor through to deletion", async () => {
  const form = await forms.createForm({ starter: "contact" }, staff);
  id = form.id;
  const data = new FormData();
  data.set("name", mark);
  data.set("message", "Hello");
  const send = (address = mark) => forms.receive(form.slug, data, address);

  expect((await send()).status).toBe(410);
  const words = { ...STARTERS.contact, name: mark };
  const base = form.updatedAt.toISOString();
  await forms.publishForm({ id, base, form: words }, staff);
  await expect(forms.publishForm({ id, base, form: words }, staff)).rejects.toThrow(/Someone else/);
  expect((await forms.getLiveForms([id])).get(id).name).toBe(mark);
  expect(await send()).toEqual({ status: 200, message: STARTERS.contact.settings.thanks });

  const [message] = await prisma.submission.findMany({ where: { formId: id } });
  seen.push(message.id);
  expect((await messagesByWeek()).at(-1).count).toBeGreaterThanOrEqual(1);
  expect(message).toMatchObject({ read: false, spam: false, data: { answers: [{ value: mark }, { value: "Hello" }] } });
  await expect(forms.deleteForm({ id }, staff)).rejects.toThrow(/People have sent messages/);

  await prisma.rateLimit.update({ where: { key: forms.limitKey(mark) }, data: { count: 20 } });
  expect((await send()).status).toBe(429);
  expect((await send(`${mark}-b`)).status).toBe(200);
  await prisma.submission.deleteMany({ where: { formId: id, id: { not: message.id } } });

  await expect(forms.eraseSubmission({ id: message.id }, staff)).rejects.toThrow(/trash first/);
  await forms.changeSubmission({ id: message.id, change: "trash" }, staff);
  await forms.eraseSubmission({ id: message.id }, staff);
  await forms.closeForm({ id }, staff);
  expect((await send()).status).toBe(410);
  await forms.deleteForm({ id }, staff);
  expect(await prisma.form.count({ where: { id } })).toBe(0);
}, 110_000);
