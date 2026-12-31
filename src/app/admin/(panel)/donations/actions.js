"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { confirmPassword } from "@/lib/auth/password";
import { methodSchema } from "@/lib/donation-rules";
import * as donations from "@/lib/donations";

const oneSchema = z.object({ id: z.string().min(1).max(60), base: z.iso.datetime(), password: methodSchema.options[0].shape.password });

/** Every change needs a Super Admin and their password, checked here and not only on the screen. */
const guarded = (schema, input, run) => runStaffAction("donation.manage", schema, input, async ({ password, ...rest }, staff) => {
  await confirmPassword(password, staff.id);
  const result = await run(rest, staff.id);
  updateTag("donations");
  revalidatePath("/admin/donations");
  return result;
});

export async function saveDonation(input) {
  return guarded(methodSchema, input, async (method, staffId) => {
    const { changed } = await donations.saveMethod(method, staffId);
    return changed ? "Saved, and not on the website. Check the details against bank records, then show them." : "Nothing was different, so nothing changed.";
  });
}

export async function showDonation(input) {
  const schema = oneSchema.extend({ checked: z.literal(true, { error: "Tick the box to say you have checked these details." }) });
  return guarded(schema, input, async (method, staffId) => {
    await donations.showMethod(method, staffId);
    return "Checked, and now on the website.";
  });
}

export async function hideDonation(input) {
  return guarded(oneSchema, input, async (method, staffId) => {
    await donations.hideMethod(method, staffId);
    return "Taken off the website.";
  });
}

export async function deleteDonation(input) {
  return guarded(oneSchema, input, async (method, staffId) => {
    await donations.deleteMethod(method, staffId);
    return "Deleted.";
  });
}
