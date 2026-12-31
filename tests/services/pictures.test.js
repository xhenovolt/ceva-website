import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";

const signedIn = vi.hoisted(() => ({ staff: null }));
vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {}, updateTag() {}, revalidatePath() {} }));
vi.mock("@/lib/auth/staff", () => ({ AccessError: class AccessError extends Error {}, requireStaff: async () => signedIn.staff }));
const { describeMedia } = await import("@/app/admin/(panel)/media/actions");
const { comingEvents, pagesShowing } = await import("@/lib/admin/dashboard");

const ids = [randomUUID(), randomUUID()];
const eventId = randomUUID();
let person;

// Uses real records without files, and removes only what it made.
beforeAll(async () => {
  person = await prisma.staff.findFirstOrThrow({ where: { role: "SUPER_ADMIN" } });
  await prisma.media.createMany({ data: ids.map((id) => ({ id, storageKey: `check/${id}`, filename: "check.webp", mimeType: "image/webp", size: 1, width: 4, height: 3, consent: "UNCONFIRMED", hasPeople: true })) });
  await prisma.entry.create({ data: { id: eventId, type: "event", title: "Check", slug: `zz-check-${eventId}`, data: { starts: "2099-01-01T10:00", place: "Iganga" } } });
});
afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { entityId: { in: [...ids, eventId] } } });
  await prisma.media.deleteMany({ where: { id: { in: ids } } });
  await prisma.entry.deleteMany({ where: { id: eventId } });
  await prisma.$disconnect();
});

describe("finishing pictures while placing them", () => {
  const items = ids.map((id) => ({ id, alt: "People at a meeting" }));
  it("lets an Author describe them but not decide on consent, and an Editor do both", async () => {
    signedIn.staff = { ...person, role: "AUTHOR" };
    expect(await describeMedia({ items, consent: "CONFIRMED" })).toMatchObject({ ok: false, message: expect.stringMatching(/Only an Editor/) });
    expect((await prisma.media.findUniqueOrThrow({ where: { id: ids[0] } })).alt).toBe("");
    const described = await describeMedia({ items, consent: "UNCONFIRMED" });
    expect(described.files.map((f) => f.problem)).toEqual(Array(2).fill("It needs a consent decision."));
    signedIn.staff = { ...person, role: "EDITOR" };
    expect((await describeMedia({ items, consent: "NOT_NEEDED" })).files.map((f) => f.problem)).toEqual([null, null]);
    expect(await prisma.auditLog.count({ where: { entityId: ids[0], action: "consent" } })).toBe(1);
  });
  it("never overrules a refusal, and asks for a description", async () => {
    await prisma.media.update({ where: { id: ids[1] }, data: { consent: "REFUSED" } });
    expect(await describeMedia({ items: [items[1]], consent: "CONFIRMED" })).toMatchObject({ ok: false, message: expect.stringMatching(/refused/) });
    expect(await describeMedia({ items: [{ id: ids[0], alt: " " }], consent: "NOT_NEEDED" })).toMatchObject({ ok: false, message: expect.stringMatching(/few words/) });
  });
});

it("shows coming events on the dashboard, and finds the pages that list them", async () => {
  expect((await comingEvents(500)).map((e) => e.id)).toContain(eventId);
  expect(Array.isArray(await pagesShowing("event"))).toBe(true);
});
