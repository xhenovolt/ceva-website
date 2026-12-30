"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { formSchema, STARTERS } from "@/lib/forms/rules";
import * as forms from "@/lib/forms/store";

const id = z.string().min(1).max(60);

function refresh() {
  updateTag("forms");
  revalidatePath("/admin/forms", "layout");
}

export async function createForm(_previous, formData) {
  let created;
  const result = await runStaffAction("form.manage", z.object({ starter: z.enum(Object.keys(STARTERS)) }), formData, async (input, staff) => {
    created = await forms.createForm(input, staff.id);
  });
  if (created) redirect(`/admin/forms/${created.id}`);
  return result;
}

export async function publishForm(input) {
  return runStaffAction("form.manage", z.object({ id, base: z.iso.datetime(), form: formSchema }), input, async (data, staff) => {
    const base = await forms.publishForm(data, staff.id);
    refresh();
    return { message: "Published. The form is open.", base };
  });
}

export async function closeForm(_previous, formData) {
  return runStaffAction("form.manage", z.object({ id }), formData, async (data, staff) => {
    await forms.closeForm(data, staff.id);
    refresh();
    return "Closed. Pages now say that the form is closed.";
  });
}

export async function deleteForm(_previous, formData) {
  return runStaffAction("form.manage", z.object({ id }), formData, async (data, staff) => {
    await forms.deleteForm(data, staff.id);
    refresh();
    return "Deleted.";
  });
}
