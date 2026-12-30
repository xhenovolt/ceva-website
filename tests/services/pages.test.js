import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
const pages = await import("@/lib/pages");

const words = (heading) => ({ content: [{ type: "Hero", props: { id: "h", heading } }] });
const path = `/zz-check-${randomUUID().slice(0, 8)}`;
let staff, id;

beforeAll(async () => { staff = (await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } })).id; });

afterAll(async () => {
  const made = (await prisma.page.findMany({ where: { path: { startsWith: path } }, select: { id: true } })).map((p) => p.id);
  await prisma.version.deleteMany({ where: { entityId: { in: made } } });
  await prisma.auditLog.deleteMany({ where: { entityType: "page", entityId: { in: made } } });
  await prisma.redirect.deleteMany({ where: { from: { startsWith: path } } });
  await prisma.page.deleteMany({ where: { id: { in: made } } });
  await prisma.$disconnect();
});

// Uses real records at a random address, and removes only what it made.
describe.concurrent("a page, from draft to live and back", () => {
  const row = () => prisma.page.findUniqueOrThrow({ where: { id } });
  const heading = async (at = path) => (await pages.getLivePage(at))?.data?.content[0].props.heading;

  it("publishes, restores and moves, one step after another", async () => {
    { // keeps drafts private, and leaves the live copy alone while editing
    id = (await pages.createPage({ title: "Check", path, data: words("") }, staff)).id;
    expect(await pages.getLivePage(path)).toBeNull();
    await expect(pages.publishPage({ id }, staff)).rejects.toThrow(/Heading is empty/);
    const base = await pages.saveDraft({ id, data: words("First"), base: (await row()).updatedAt.toISOString() }, staff);
    await pages.publishPage({ id }, staff);
    expect(await heading()).toBe("First");
    expect(pages.hasChanges(await row())).toBe(false);
    await expect(pages.saveDraft({ id, data: words("Stale"), base }, staff)).rejects.toThrow(/Someone else changed/);
    await pages.saveDraft({ id, data: words("Second"), base: (await row()).updatedAt.toISOString() }, staff);
    expect(await heading()).toBe("First");
    expect(pages.hasChanges(await row())).toBe(true);
    await pages.publishPage({ id }, staff);
    expect(await heading()).toBe("Second");
    }
    { // restores an earlier version to the draft only
    const versions = await prisma.version.findMany({ where: { entityId: id, label: "Published" }, orderBy: { createdAt: "asc" } });
    await pages.restoreVersion({ id, versionId: versions[0].id }, staff);
    expect((await row()).draft.content[0].props.heading).toBe("First");
    expect(await heading()).toBe("Second");
    }
    { // forwards old addresses, without chains or loops
    const move = (to) => pages.savePageDetails({ id, title: "Check", path: to, seo: {} }, staff);
    await move(`${path}-b`);
    await move(`${path}-c`);
    expect(await pages.getLivePage(path)).toMatchObject({ redirect: `${path}-c`, permanent: true });
    expect(await pages.getLivePage(`${path}-b`)).toMatchObject({ redirect: `${path}-c` });
    await move(path);
    expect(await heading()).toBe("Second");
    expect(await pages.getLivePage(`${path}-c`)).toMatchObject({ redirect: path });
    await expect(move("/admin/x")).rejects.toThrow(/used by the website/);
    }
  }, 100_000);
});

describe.concurrent("scheduling and removing", () => {
  it("goes live on time, copies, and leaves the site when trashed", async () => {
    const at = `${path}-later`;
    const page = await pages.createPage({ title: "Later", path: at, data: words("On time") }, staff);
    const publishAt = new Date(Date.now() + 9000);
    await pages.publishPage({ id: page.id, publishAt }, staff);
    expect(await pages.getLivePage(at)).toBeNull();
    await new Promise((done) => setTimeout(done, publishAt - Date.now() + 200));
    expect((await pages.getLivePage(at)).title).toBe("Later");
    const copy = await pages.duplicatePage({ id: page.id }, staff);
    expect(await pages.getLivePage(copy.path)).toBeNull();
    await pages.unpublishPage({ id: page.id }, staff);
    expect(await pages.getLivePage(at)).toBeNull();
    await pages.publishPage({ id: page.id }, staff);
    await pages.trashPage({ id: page.id }, staff);
    expect(await pages.getLivePage(at)).toBeNull();
    await pages.untrashPage({ id: page.id }, staff);
    expect((await prisma.page.findUniqueOrThrow({ where: { id: page.id } })).status).toBe("DRAFT");
  }, 100_000);
});
