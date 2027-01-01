"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { deleteRedirect, saveRedirect } from "@/lib/redirects";

const id = z.string().min(1).max(60);
const input = z.object({
  id: id.optional(),
  from: z.string().trim().min(1, "Type the old address.").max(500, "That address is too long."),
  to: z.string().trim().min(1, "Type the new address.").max(500, "That address is too long."),
  lasting: z.enum(["yes", "no"]).transform((answer) => answer === "yes"),
});

function refresh() {
  updateTag("pages");
  revalidatePath("/admin/redirects");
}

export async function saveRedirectAction(_previous, formData) {
  return runStaffAction("redirect.manage", input, formData, async (data, staff) => {
    const { from, to } = await saveRedirect(data, staff.id);
    refresh();
    return `Saved. ${from} now leads to ${to}`;
  });
}

export async function deleteRedirectAction(_previous, formData) {
  return runStaffAction("redirect.manage", z.object({ id }), formData, async (data, staff) => {
    await deleteRedirect(data, staff.id);
    refresh();
    return "Removed.";
  });
}
