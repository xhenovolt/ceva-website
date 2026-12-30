"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import * as sections from "@/lib/sections";

const id = z.string().min(1).max(60);
const name = z.string().trim().min(2, "Give the section a name.").max(120, "Keep the name under 120 characters.");

function refresh() {
  updateTag("sections");
  revalidatePath("/admin/sections", "layout");
}

export async function createSection(_previous, formData) {
  let created;
  const result = await runStaffAction("content.draft", z.object({ name }), formData, async (input, staff) => {
    created = await sections.createSection(input, staff.id);
  });
  if (created) redirect(`/admin/sections/${created.id}/edit`);
  return result;
}

/** Called by the editor. Does not touch live pages. */
export async function saveSectionDraft(input) {
  return runStaffAction("content.draft", z.object({ id, base: z.iso.datetime(), data: z.looseObject({}) }), input, async (data, staff) => ({
    message: "All changes saved", base: await sections.saveSectionDraft(data, staff.id),
  }));
}

export async function publishSection(input) {
  return runStaffAction("content.publish", z.object({ id }), input, async (data, staff) => {
    const base = await sections.publishSection(data, staff.id);
    refresh();
    return { message: "Published. Every page that uses this section has changed.", base };
  });
}

export async function publishSectionFromForm(_previous, formData) {
  return publishSection({ id: formData.get("id") });
}

const simple = (permission, schema, run, message) => async (formData) =>
  runStaffAction(permission, schema, formData, async (input, staff) => {
    await run(input, staff.id);
    refresh();
    return message;
  });

const rename = simple("content.publish", z.object({ id, name }), sections.renameSection, "Saved.");
const restore = simple("content.publish", z.object({ id, versionId: id }), sections.restoreSection, "Restored to the draft. Check it, then publish.");
const untrash = simple("content.delete", z.object({ id }), sections.untrashSection, "Restored as a draft.");
const trash = simple("content.delete", z.object({ id }), sections.trashSection, "Moved to the trash.");

export async function renameSection(_previous, formData) { return rename(formData); }
export async function restoreSection(_previous, formData) { return restore(formData); }
export async function untrashSection(_previous, formData) { return untrash(formData); }
export async function trashSection(_previous, formData) {
  const result = await trash(formData);
  if (result.ok) redirect("/admin/sections?view=trash");
  return result;
}
