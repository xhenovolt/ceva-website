"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { CHANGE_NAMES, changeSubmission, eraseSubmission } from "@/lib/forms/store";

const id = z.string().min(1).max(60);

export async function changeMessage(_previous, formData) {
  // Deleting for good removes personal details, so it needs a higher role than reading them.
  const erase = formData.get("change") === "erase";
  const result = erase
    ? await runStaffAction("personal-data.manage", z.object({ id }), formData, (data, staff) => eraseSubmission(data, staff.id))
    : await runStaffAction("inbox.manage", z.object({ id, change: z.enum(CHANGE_NAMES) }), formData, (data, staff) => changeSubmission(data, staff.id));
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}
