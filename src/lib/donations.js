import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "./audit";
import { DETAILS, KINDS, mask } from "./donation-rules";
import { UserError } from "./errors";
import { prisma } from "./prisma";

/**
 * Bank and PayPal details. Callers must have checked for a Super Admin and their password.
 * Any edit takes the details off the website until someone checks them again.
 */

const STALE = "Someone else changed these details. Reload the page and look at them again.";
const log = (tx, staffId, action, { id }, summary, detail) => audit({ staffId, action, entityType: "donation", entityId: id, summary, ...(detail && { detail }) }, tx);

async function change(tx, { id, base }, data) {
  const { count } = await tx.donationMethod.updateMany({ where: { id, updatedAt: new Date(base) }, data });
  if (!count) throw new UserError(STALE);
}

async function methodOrFail(tx, id) {
  const method = await tx.donationMethod.findUnique({ where: { id } });
  if (!method) throw new UserError("Those details no longer exist.");
  return method;
}

/** @returns {Promise<{ id: string, changed: boolean }>} */
export async function saveMethod({ id, base, kind, label, details }, staffId) {
  return prisma.$transaction(async (tx) => {
    if (!id) {
      const made = await tx.donationMethod.create({ data: { kind, label, details } });
      await log(tx, staffId, "create", made, `Added donation details: ${label}. Not on the website yet`);
      return { id: made.id, changed: true };
    }
    const before = await methodOrFail(tx, id);
    if (before.kind !== kind) throw new UserError("Add new details instead of changing the kind.");
    const was = { label: before.label, ...before.details };
    const now = { label, ...details };
    const changed = Object.keys(now).filter((name) => (was[name] ?? "") !== now[name]);
    if (!changed.length) return { id, changed: false };
    await change(tx, { id, base }, { label, details, published: false, verifiedAt: null, verifiedBy: null });
    const names = changed.map((name) => (KINDS[kind].fields[name]?.label ?? "Name").toLowerCase()).join(", ");
    await log(tx, staffId, "update", before, `Changed donation details for ${before.label}: ${names}.${before.published ? " They are off the website until checked" : ""}`,
      Object.fromEntries(changed.map((name) => [name, { before: mask(was[name]), after: mask(now[name]) }])));
    return { id, changed: true };
  });
}

export async function showMethod({ id, base }, staffId) {
  await prisma.$transaction(async (tx) => {
    const method = await methodOrFail(tx, id);
    if (!DETAILS[method.kind]?.safeParse(method.details).success) throw new UserError("Some details are missing or wrong. Edit them first.");
    await change(tx, { id, base }, { published: true, verifiedAt: new Date(), verifiedBy: staffId });
    await log(tx, staffId, "publish", method, `Checked the donation details for ${method.label} and put them on the website`);
  });
}

export async function hideMethod({ id, base }, staffId) {
  await prisma.$transaction(async (tx) => {
    const method = await methodOrFail(tx, id);
    await change(tx, { id, base }, { published: false, verifiedAt: null, verifiedBy: null });
    await log(tx, staffId, "unpublish", method, `Took the donation details for ${method.label} off the website`);
  });
}

export async function deleteMethod({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const method = await methodOrFail(tx, id);
    const { count } = await tx.donationMethod.deleteMany({ where: { id, published: false } });
    if (!count) throw new UserError("Take these details off the website first.");
    await log(tx, staffId, "delete", method, `Deleted the donation details for ${method.label}`);
  });
}

const ORDER = [{ order: "asc" }, { createdAt: "asc" }];

export async function listMethods() {
  const methods = await prisma.donationMethod.findMany({ orderBy: ORDER });
  const people = await prisma.staff.findMany({ where: { id: { in: methods.map((m) => m.verifiedBy).filter(Boolean) } }, select: { id: true, name: true } });
  const names = new Map(people.map((p) => [p.id, p.name]));
  return methods.map((m) => ({
    id: m.id, kind: m.kind, label: m.label, details: m.details, shown: m.published,
    base: m.updatedAt.toISOString(), checkedAt: m.verifiedAt?.toISOString() ?? null, checkedBy: names.get(m.verifiedBy) ?? null,
  }));
}

/** Only details that a Super Admin has checked. Also used in the page editor, so nobody sees unchecked ones there. */
export async function getCheckedMethods() {
  const methods = await prisma.donationMethod.findMany({ where: { published: true, verifiedAt: { not: null } }, orderBy: ORDER });
  return methods.flatMap(({ id, kind, label, details }) => {
    const checked = DETAILS[kind]?.safeParse(details);
    return checked?.success ? [{ id, kind, label, details: checked.data }] : [];
  });
}

export async function getLiveDonations() {
  "use cache";
  cacheTag("donations");
  cacheLife("days");
  return getCheckedMethods();
}

const WEEK = 7 * 24 * 60 * 60 * 1000;
/** Shown on every Super Admin's dashboard, because a changed account number is how donations get stolen. */
export const recentDonationChanges = () => prisma.auditLog.findMany({
  where: { entityType: "donation", createdAt: { gt: new Date(Date.now() - WEEK) } },
  orderBy: { createdAt: "desc" }, take: 10, include: { staff: { select: { name: true } } },
});
