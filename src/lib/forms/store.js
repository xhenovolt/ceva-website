import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { cacheLife, cacheTag } from "next/cache";
import { audit } from "../audit";
import { getHistory, keepPublished, STALE } from "../design";
import { getEnv } from "../env";
import { UserError } from "../errors";
import { prisma } from "../prisma";
import { formSchema, looksLikeSpam, readAnswers, STARTERS } from "./rules";

const log = (tx, staffId, action, form, summary) => audit({ staffId, action, entityType: "form", entityId: form.id, summary }, tx);
const contentOf = ({ name, fields, settings }) => ({ name, fields, settings });

async function formOrFail(id, db = prisma) {
  const form = await db.form.findUnique({ where: { id } });
  if (!form) throw new UserError("That form no longer exists.");
  return form;
}

/** Pages and shared sections that show a form, live or in a draft. */
export function findFormUses(id, db = prisma) {
  const like = `%"${id}"%`;
  return db.$queryRaw`
    select id, title as name, 'pages' as place from "Page" where "deletedAt" is null and (draft::text like ${like} or published::text like ${like})
    union all
    select id, name, 'sections' from "Section" where "deletedAt" is null and (draft::text like ${like} or published::text like ${like})`;
}

export async function createForm({ starter }, staffId) {
  return prisma.$transaction(async (tx) => {
    const form = await tx.form.create({ data: { ...STARTERS[starter], slug: randomBytes(9).toString("base64url"), active: false } });
    await log(tx, staffId, "create", form, `Created the form ${form.name}`);
    return form;
  });
}

export async function getFormWork(id) {
  const form = await prisma.form.findUnique({ where: { id } });
  if (!form) return null;
  const history = await getHistory("form", id, (data) => formSchema.safeParse(data).data);
  return { id, form: contentOf(form), active: form.active, base: form.updatedAt.toISOString(), history };
}

/** Puts the questions live. Answers already received keep the questions they were given to. */
export async function publishForm({ id, base, form }, staffId) {
  return prisma.$transaction(async (tx) => {
    await formOrFail(id, tx);
    const now = new Date();
    const { count } = await tx.form.updateMany({ where: { id, updatedAt: new Date(base) }, data: { ...form, active: true, updatedAt: now } });
    if (!count) throw new UserError(STALE);
    await keepPublished(tx, "form", id, form, staffId);
    await log(tx, staffId, "publish", { id }, `Published the form ${form.name}`);
    return now.toISOString();
  });
}

export async function closeForm({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const form = await formOrFail(id, tx);
    await tx.form.update({ where: { id }, data: { active: false } });
    await log(tx, staffId, "unpublish", form, `Closed the form ${form.name}`);
  });
}

export async function deleteForm({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const form = await formOrFail(id, tx);
    const uses = await findFormUses(id, tx);
    if (uses.length) throw new UserError(`It is still used on ${uses.map((u) => u.name).slice(0, 5).join(", ")}. Remove it there first, and publish.`);
    // Deleting a form would take its messages with it.
    if (await tx.submission.count({ where: { formId: id } })) throw new UserError("People have sent messages with this form. Close it instead, or delete its messages for good first.");
    await tx.form.delete({ where: { id } });
    await log(tx, staffId, "delete", form, `Deleted the form ${form.name}`);
  });
}

export const listForms = () => prisma.form.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { submissions: { where: { deletedAt: null, spam: false } } } } } });

/** Forms for the page editor, drawn as they are now. */
export async function getFormsForEditor() {
  const forms = await prisma.form.findMany({ orderBy: { name: "asc" } });
  return forms.map((form) => ({ id: form.id, name: form.name, live: form.active, form: { slug: form.slug, ...contentOf(form) } }));
}

// ---------- What visitors see and send ----------

/** Open forms by id. A closed form is left out. */
export async function getLiveForms(ids) {
  "use cache";
  cacheTag("forms");
  cacheLife("days");
  const forms = await prisma.form.findMany({ where: { id: { in: ids }, active: true } });
  return new Map(forms.map((form) => [form.id, { slug: form.slug, ...contentOf(form) }]));
}

const WINDOW = 10 * 60 * 1000;
const MOST = 20;

/** Phone networks share one address between many people, so the limit is generous. Addresses are never stored as they are. */
export const limitKey = (address) => `form:${createHmac("sha256", getEnv("auth").NEON_AUTH_COOKIE_SECRET).update(address).digest("base64url")}`;

async function tooMany(address) {
  const key = limitKey(address);
  const now = Date.now();
  await prisma.rateLimit.deleteMany({ where: { key: { startsWith: "form:" }, lastRequest: { lt: now - WINDOW } } });
  const [row] = await prisma.$queryRaw`
    insert into "RateLimit" (id, key, count, "lastRequest") values (${key}, ${key}, 1, ${now})
    on conflict (key) do update set count = "RateLimit".count + 1 returning count`;
  return row.count > MOST;
}

/**
 * Checks and keeps what a visitor sent.
 * @returns {Promise<{ status: number, message: string, field?: string }>}
 */
export async function receive(slug, data, address) {
  const form = await prisma.form.findUnique({ where: { slug } });
  if (!form?.active) return { status: 410, message: "This form is closed at the moment." };
  const { answers, problem } = readAnswers(form.fields, data);
  if (problem) return { status: 422, ...problem };
  if (await tooMany(address)) return { status: 429, message: "Too many messages came from this connection. Please try again in ten minutes." };
  await prisma.submission.create({ data: { formId: form.id, data: { answers }, spam: looksLikeSpam(data, answers) } });
  return { status: 200, message: form.settings.thanks };
}

// ---------- Inbox ----------

export const VIEWS = {
  new: { label: "New", where: { deletedAt: null, spam: false, read: false } },
  all: { label: "All", where: { deletedAt: null, spam: false } },
  spam: { label: "Possible spam", where: { deletedAt: null, spam: true } },
  trash: { label: "Trash", where: { deletedAt: { not: null } } },
};

export const countNew = () => prisma.submission.count({ where: VIEWS.new.where });

const CHANGES = {
  read: { read: true }, unread: { read: false }, spam: { spam: true }, notSpam: { spam: false },
  trash: { deletedAt: true }, untrash: { deletedAt: null },
};
export const CHANGE_NAMES = Object.keys(CHANGES);

export async function changeSubmission({ id, change }, staffId) {
  const data = change === "trash" ? { deletedAt: new Date() } : CHANGES[change];
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.submission.updateMany({ where: { id }, data });
    if (!count) throw new UserError("That message no longer exists.");
    if (change === "trash" || change === "untrash") {
      await audit({ staffId, action: change === "trash" ? "trash" : "restore", entityType: "submission", entityId: id, summary: change === "trash" ? "Moved a message to the trash" : "Took a message out of the trash" }, tx);
    }
  });
}

/** Removes someone's details completely, as the law lets them ask. The log says it happened, not what was in it. */
export async function eraseSubmission({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.submission.deleteMany({ where: { id, deletedAt: { not: null } } });
    if (!count) throw new UserError("Move the message to the trash first.");
    await audit({ staffId, action: "delete", entityType: "submission", entityId: id, summary: "Deleted a message for good" }, tx);
  });
}
