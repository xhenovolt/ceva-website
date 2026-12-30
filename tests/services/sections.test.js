import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const pages = await import("@/lib/pages");
const sections = await import("@/lib/sections");
const templates = await import("@/lib/templates");

const mark = `zz-check-${randomUUID().slice(0, 8)}`;
const hero = (heading) => ({ content: [{ type: "Hero", props: { id: "h", heading } }] });
let staff;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });
afterAll(async () => {
  const ids = [
    ...await prisma.page.findMany({ where: { path: { startsWith: `/${mark}` } }, select: { id: true } }),
    ...await prisma.section.findMany({ where: { name: { startsWith: mark } }, select: { id: true } }),
    ...await prisma.auditLog.findMany({ where: { entityType: "template", summary: { contains: mark } }, select: { entityId: true } }),
  ].map((row) => row.id ?? row.entityId);
  await prisma.version.deleteMany({ where: { entityId: { in: ids } } });
  await prisma.auditLog.deleteMany({ where: { entityId: { in: ids } } });
  await prisma.page.deleteMany({ where: { path: { startsWith: `/${mark}` } } });
  await prisma.section.deleteMany({ where: { name: { startsWith: mark } } });
  await prisma.template.deleteMany({ where: { name: { startsWith: mark } } });
  await prisma.$disconnect();
});

it.concurrent("changes every page that shows a shared section, but only when published", async () => {
  const { id, updatedAt } = await sections.createSection({ name: mark }, staff);
  const page = await pages.createPage({ title: "Check", path: `/${mark}`, data: { content: [...hero("Main").content, { type: "Shared", props: { id: "s", section: { id, name: mark } } }] } }, staff);
  await expect(pages.publishPage({ id: page.id }, staff)).rejects.toThrow(/has not been published yet/);
  await expect(sections.publishSection({ id }, staff)).rejects.toThrow(/Add at least one section/);
  const shown = async () => (await sections.getLiveParts((await pages.getLivePage(`/${mark}`)).data.content)).sections.get(id)?.[0].props.heading;

  await sections.saveSectionDraft({ id, data: hero("First"), base: updatedAt.toISOString() }, staff);
  await expect(sections.saveSectionDraft({ id, data: hero("Stale"), base: updatedAt.toISOString() }, staff)).rejects.toThrow(/Someone else changed/);
  const base = await sections.publishSection({ id }, staff);
  await pages.publishPage({ id: page.id }, staff);
  expect(await shown()).toBe("First");
  await sections.saveSectionDraft({ id, data: hero("Second"), base }, staff);
  expect(await shown()).toBe("First");
  await sections.publishSection({ id }, staff);
  expect(await shown()).toBe("Second");

  await expect(sections.trashSection({ id }, staff)).rejects.toThrow(/still used on Check/);
  await pages.trashPage({ id: page.id }, staff);
  await sections.trashSection({ id }, staff);
  await sections.untrashSection({ id }, staff);
}, 100_000);

it.concurrent("saves a page as a template, and starts a page from it", async () => {
  const page = await pages.createPage({ title: "Check", path: `/${mark}-t`, data: hero("From a template") }, staff);
  const save = (name) => templates.saveTemplate({ id: page.id, name, description: "" }, staff);
  await save(mark);
  await expect(save(mark.toUpperCase())).rejects.toThrow(/already a template/);
  await expect(save("story")).rejects.toThrow(/already a template/);
  const { id } = await prisma.template.findFirstOrThrow({ where: { name: mark } });
  expect((await templates.getTemplateData(id)).content[0].props.heading).toBe("From a template");
  await templates.deleteTemplate({ id }, staff);
  await expect(templates.getTemplateData(id)).rejects.toThrow(/no longer exists/);
}, 100_000);
