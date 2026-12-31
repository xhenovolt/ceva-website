"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { COLLECTIONS } from "@/lib/collections";
import * as entries from "@/lib/entries";
import { UserError } from "@/lib/errors";

const id = z.string().min(1).max(60);
const title = z.string().trim().min(2, "Give it a title.").max(140, "Keep the title under 140 characters.");

function refresh() {
  updateTag("entries");
  // Old addresses of entries are kept with those of pages.
  updateTag("pages");
  revalidatePath("/admin/entries", "layout");
}

export async function createEntry(_previous, formData) {
  let created;
  const result = await runStaffAction("content.draft", z.object({ type: z.enum(Object.keys(COLLECTIONS)), title }), formData, async (input, staff) => {
    created = await entries.createEntry(input, staff.id);
  });
  if (created) redirect(`/admin/entries/${created.id}/edit`);
  return result;
}

/** Called by the editor. Does not touch the live copy. */
export async function saveEntryDraft(input) {
  return runStaffAction("content.draft", z.object({ id, base: z.iso.datetime(), title, data: z.looseObject({}) }), input, async (data, staff) => ({
    message: "All changes saved", base: await entries.saveEntryDraft(data, staff.id),
  }));
}

export async function publishEntry(input) {
  return runStaffAction("content.publish", z.object({ id }), input, async (data, staff) => {
    const base = await entries.publishEntry(data, staff.id);
    refresh();
    return { message: "Published. Visitors can see it now.", base };
  });
}

export async function publishEntryFromForm(_previous, formData) {
  return publishEntry({ id: formData.get("id") });
}

const schedule = z.object({
  id, when: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Choose a date and time.").transform((v) => new Date(`${v}:00+03:00`)),
});

export async function scheduleEntry(_previous, formData) {
  return runStaffAction("content.publish", schedule, formData, async (input, staff) => {
    await entries.publishEntry({ id: input.id, publishAt: input.when }, staff.id);
    refresh();
    return "Scheduled. It goes live within a few minutes of that time.";
  });
}

const details = z.object({
  id,
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use small letters, numbers and dashes in the address.").max(100, "Keep the address under 100 characters."),
  seoTitle: z.string().trim().max(70, "Keep the search title under 70 characters."),
  seoDescription: z.string().trim().max(170, "Keep the search description under 170 characters."),
});

export async function saveEntryDetails(_previous, formData) {
  return runStaffAction("content.publish", details, formData, async ({ seoTitle, seoDescription, ...input }, staff) => {
    await entries.saveEntryDetails({ ...input, seo: { title: seoTitle, description: seoDescription } }, staff.id);
    refresh();
    return "Saved. A new address works at once. The search details go live when you publish.";
  });
}

const simple = (permission, run, message) => async (formData) =>
  runStaffAction(permission, z.object({ id, versionId: id.optional() }), formData, async (input, staff) => {
    await run(input, staff.id);
    refresh();
    return message;
  });

const unpublish = simple("content.publish", entries.unpublishEntry, "It is off the website. Your draft is safe.");
const restore = simple("content.publish", entries.restoreEntry, "Restored to the draft. Check it, then publish.");
const trash = simple("content.delete", entries.trashEntry, "Moved to the trash.");

export async function unpublishEntry(_previous, formData) { return unpublish(formData); }
export async function restoreEntry(_previous, formData) { return restore(formData); }
export async function trashEntry(_previous, formData) {
  const result = await trash(formData);
  if (result.ok) redirect("/admin/entries");
  return result;
}

const MANY = {
  publish: ["content.publish", entries.publishEntry, "published"],
  unpublish: ["content.publish", entries.unpublishEntry, "taken off the website"],
  trash: ["content.delete", entries.trashEntry, "moved to the trash"],
  untrash: ["content.delete", entries.untrashEntry, "restored as drafts"],
};

/** The buttons above and inside the list: something for every ticked entry, or one step up or down. */
export async function changeEntries(_previous, formData) {
  const [what, moved] = String(formData.get("do")).split(":");
  if (what === "up" || what === "down") {
    return runStaffAction("content.publish", z.object({ id }), { id: moved }, async (input, staff) => {
      await entries.moveEntry({ id: input.id, by: what === "up" ? -1 : 1 }, staff.id);
      refresh();
      return "Moved.";
    });
  }
  if (!Object.hasOwn(MANY, what)) return { ok: false, message: "Choose what to do." };
  const [permission, run, done] = MANY[what];
  const ids = z.object({ ids: z.array(id).min(1, "Tick at least one entry first.").max(100, "Tick up to 100 entries at a time.") });
  return runStaffAction(permission, ids, { ids: formData.getAll("id") }, async (input, staff) => {
    let count = 0;
    const failed = [];
    for (const one of input.ids) {
      try { await run({ id: one }, staff.id); count++; } catch (error) {
        if (!(error instanceof UserError)) throw error;
        failed.push(error.message);
      }
    }
    if (count) refresh();
    if (!failed.length) return `${count} ${done}.`;
    throw new UserError(`${count} ${done}, ${failed.length} not. ${failed[0]}`);
  });
}
