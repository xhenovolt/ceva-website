"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { audit } from "@/lib/audit";
import { getAuth } from "@/lib/auth/server";
import { UserError } from "@/lib/errors";
import { ROLE_LABELS, ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { siteSettingsSchema } from "@/lib/settings";

const role = z.enum(ROLES, { message: "Choose a role." });
/** Neon's own admin role lets its holder create logins, so only Super Admins get it. */
const authRole = (r) => (r === "SUPER_ADMIN" ? "admin" : "user");

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Enter the person's name.").max(100),
  email: z.email("Enter a valid email address.").transform((v) => v.toLowerCase()),
  role,
});

/**
 * Someone may have tried Google before being invited, which leaves a login behind.
 * It is reused only if its address was verified, so nobody can claim another person's.
 */
async function findOrCreateLogin({ name, email, role: staffRole }) {
  const { admin } = getAuth();
  const [existing] = await prisma.$queryRaw`
    select id::text as id, "emailVerified" as verified from neon_auth."user" where lower(email) = ${email}`;
  if (existing) {
    if (!existing.verified) throw new UserError("A login with that address exists but was never verified. Ask the developer to remove it first.");
    const { error } = await admin.setRole({ userId: existing.id, role: authRole(staffRole) });
    if (error) throw new UserError("Their login could not be updated. Please try again.");
    return existing.id;
  }
  const { data, error } = await admin.createUser({
    name,
    email,
    // Never shown or stored: the person uses Google, or sets their own with an emailed code.
    password: randomBytes(32).toString("base64url"),
    role: authRole(staffRole),
  });
  if (error || !data?.user) throw new UserError("The login could not be created. Please try again.");
  return data.user.id;
}

export async function inviteStaff(_previous, formData) {
  return runStaffAction("user.manage", inviteSchema, formData, async (input, actor) => {
    if (await prisma.staff.findUnique({ where: { email: input.email } })) {
      throw new UserError("Someone with that email address is already on the staff list.");
    }
    const authUserId = await findOrCreateLogin(input);
    await prisma.$transaction(async (tx) => {
      const staff = await tx.staff.create({ data: { ...input, authUserId } });
      await audit({ staffId: actor.id, action: "invite", entityType: "staff", entityId: staff.id, summary: `Added ${input.name} as ${ROLE_LABELS[input.role]}` }, tx);
    });
    revalidatePath("/admin/staff");
    return `${input.name} was added. They can now sign in with Google, or open /admin/set-password, using ${input.email}.`;
  });
}

const updateSchema = z.object({
  id: z.string().min(1),
  role,
  disabled: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export async function updateStaff(_previous, formData) {
  return runStaffAction("user.manage", updateSchema, formData, async (input, actor) => {
    if (input.id === actor.id) throw new UserError("You cannot change your own role or access.");
    const target = await prisma.staff.findUnique({ where: { id: input.id } });
    if (!target) throw new UserError("That person is no longer on the staff list.");
    // Tighten Neon's role before ours, so a failure never leaves someone with too much.
    if (target.authUserId) {
      const wanted = input.disabled ? "user" : authRole(input.role);
      const { error } = await getAuth().admin.setRole({ userId: target.authUserId, role: wanted });
      if (error) throw new UserError("Their login could not be updated. Nothing was changed.");
      if (input.disabled) await getAuth().admin.revokeUserSessions({ userId: target.authUserId });
    }
    await prisma.$transaction(async (tx) => {
      await tx.staff.update({ where: { id: target.id }, data: { role: input.role, disabled: input.disabled } });
      await audit({
        staffId: actor.id, action: "update", entityType: "staff", entityId: target.id,
        summary: `Set ${target.name} to ${ROLE_LABELS[input.role]}${input.disabled ? ", access off" : ""}`,
        detail: { before: { role: target.role, disabled: target.disabled }, after: { role: input.role, disabled: input.disabled } },
      }, tx);
    });
    revalidatePath("/admin/staff");
    return "Saved.";
  });
}

export async function saveSettings(_previous, formData) {
  return runStaffAction("settings.manage", siteSettingsSchema, formData, async (value, actor) => {
    await prisma.$transaction(async (tx) => {
      const before = await tx.setting.findUnique({ where: { key: "site" } });
      await tx.setting.upsert({ where: { key: "site" }, create: { key: "site", value }, update: { value } });
      const changed = Object.keys(value).filter((k) => (before?.value?.[k] ?? "") !== value[k]);
      await audit({ staffId: actor.id, action: "update", entityType: "settings", entityId: "site", summary: changed.length ? `Changed site settings: ${changed.join(", ")}` : "Saved site settings without changes", detail: { before: before?.value ?? null, after: value } }, tx);
    });
    updateTag("settings");
    return "Site settings saved.";
  });
}
