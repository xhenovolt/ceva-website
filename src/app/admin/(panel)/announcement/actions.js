"use server";

import { updateTag } from "next/cache";
import { runStaffAction } from "@/lib/admin/action";
import { announcementForm, announcementNow } from "@/lib/brand";
import { saveSetting } from "@/lib/design";

export async function saveAnnouncement(_previous, formData) {
  return runStaffAction("content.publish", announcementForm, formData, async (value, staff) => {
    await saveSetting("announcement", value, value.on ? `Set the announcement to “${value.text}”` : "Turned the announcement off", staff.id);
    updateTag("announcement");
    const { show, changes } = announcementNow(value);
    if (show) return "Saved. Visitors can see it now.";
    if (changes) return "Saved. It shows within a few minutes of its start time.";
    return value.on ? "Saved, but its end time has passed, so nobody can see it." : "Saved. The announcement is off.";
  });
}
