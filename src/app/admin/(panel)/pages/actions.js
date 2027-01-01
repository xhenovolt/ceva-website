"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import * as pages from "@/lib/pages";
import * as templates from "@/lib/templates";

const id = z.string().min(1).max(60);
const title = z.string().trim().min(2, "Give the page a name.").max(120, "Keep the name under 120 characters.");
const path = z.string().trim().toLowerCase().transform((v) => `/${v.replace(/^\/+|\/+$/g, "")}`);

function refresh() {
  updateTag("pages");
  revalidatePath("/admin/pages", "layout");
}

export async function createPage(_previous, formData) {
  let created;
  const result = await runStaffAction("content.draft", z.object({ title, path, template: id.default("blank") }), formData, async ({ template, ...input }, staff) => {
    created = await pages.createPage({ ...input, data: await templates.getTemplateData(template) }, staff.id);
  });
  if (created) redirect(`/admin/pages/${created.id}/edit`);
  return result;
}

/** Called by the editor. Does not touch the live page. */
export async function saveDraft(input) {
  return runStaffAction("content.draft", z.object({ id, base: z.iso.datetime(), data: z.looseObject({}) }), input, async (data, staff) => ({
    message: "All changes saved", base: await pages.saveDraft(data, staff.id),
  }));
}

export async function publishNow(input) {
  return runStaffAction("content.publish", z.object({ id }), input, async (data, staff) => {
    const base = await pages.publishPage(data, staff.id);
    refresh();
    return { message: "Published. Visitors can see it now.", base };
  });
}

export async function publishFromForm(_previous, formData) {
  return publishNow({ id: formData.get("id") });
}

const schedule = z.object({
  id, when: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Choose a date and time.").transform((v) => new Date(`${v}:00+03:00`)),
});

export async function schedulePage(_previous, formData) {
  return runStaffAction("content.publish", schedule, formData, async (input, staff) => {
    await pages.publishPage({ id: input.id, publishAt: input.when }, staff.id);
    refresh();
    return "Scheduled. It goes live within a few minutes of that time.";
  });
}

const details = z.object({
  id, title, path,
  seoTitle: z.string().trim().max(70, "Keep the search title under 70 characters."),
  seoDescription: z.string().trim().max(170, "Keep the search description under 170 characters."),
});

export async function savePageDetails(_previous, formData) {
  // Changing an address moves a live page at once, so it needs publishing rights.
  return runStaffAction("content.publish", details, formData, async ({ seoTitle, seoDescription, ...input }, staff) => {
    await pages.savePageDetails({ ...input, seo: { title: seoTitle, description: seoDescription } }, staff.id);
    refresh();
    return "Saved. A new address works at once. The name and search details go live when you publish.";
  });
}

const simple = (permission, run, message) => async (formData) =>
  runStaffAction(permission, z.object({ id, versionId: id.optional() }), formData, async (input, staff) => {
    await run(input, staff.id);
    refresh();
    return message;
  });

const unpublish = simple("content.publish", pages.unpublishPage, "The page is off the website. Your draft is safe.");
const restore = simple("content.publish", pages.restoreVersion, "Restored to the draft. Check it, then publish.");
const duplicate = simple("content.draft", pages.duplicatePage, "Copied. The copy is in the page list.");
const untrash = simple("content.delete", pages.untrashPage, "Restored as a draft.");
const trash = simple("content.delete", pages.trashPage, "Moved to the trash.");

export async function unpublishPage(_previous, formData) { return unpublish(formData); }
export async function restoreVersion(_previous, formData) { return restore(formData); }
export async function duplicatePage(_previous, formData) { return duplicate(formData); }
export async function untrashPage(_previous, formData) { return untrash(formData); }
export async function trashPage(_previous, formData) {
  const result = await trash(formData);
  if (result.ok) redirect("/admin/pages?view=trash");
  return result;
}

const template = z.object({
  id,
  name: z.string().trim().min(2, "Give the template a name.").max(60, "Keep the name under 60 characters."),
  description: z.string().trim().max(160, "Keep the note under 160 characters."),
});

export async function saveTemplate(_previous, formData) {
  return runStaffAction("content.publish", template, formData, async (input, staff) => {
    await templates.saveTemplate(input, staff.id);
    revalidatePath("/admin/pages");
    return `Saved. Choose ${input.name} when you add a page.`;
  });
}

export async function deleteTemplate(_previous, formData) {
  return runStaffAction("content.delete", z.object({ id }), formData, async (input, staff) => {
    await templates.deleteTemplate(input, staff.id);
    revalidatePath("/admin/pages");
    return "Deleted.";
  });
}

/** Removes the note about missing content, once it is dealt with. */
export async function clearReminder(input) {
  return runStaffAction("content.draft", z.object({ kind: z.enum(["page", "entry"]), id }), input, async (data, staff) => {
    await pages.clearReminder(data, staff.id);
    revalidatePath("/admin", "layout");
    return { message: "Reminder removed." };
  });
}
