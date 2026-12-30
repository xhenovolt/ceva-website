"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import * as design from "@/lib/design";
import { themeSchema } from "@/lib/theme";

const base = z.iso.datetime().nullable();
const name = z.string().trim().min(2, "Give the look a name.").max(60, "Keep the name under 60 characters.");

export async function publishTheme(input) {
  return runStaffAction("theme.manage", z.object({ tokens: themeSchema, base }), input, async (data, staff) => {
    const saved = await design.publishTheme(data, staff.id);
    updateTag("theme");
    return { message: "Published. The whole website has the new look.", base: saved };
  });
}

export async function saveLook(input) {
  return runStaffAction("theme.manage", z.object({ name, tokens: themeSchema }), input, async (data, staff) => {
    const { look, replaced } = await design.saveLook(data, staff.id);
    return { message: replaced ? `Updated the saved look ${look.name}.` : `Saved as ${look.name}. The website has not changed.`, look };
  });
}

export async function deleteLook(input) {
  return runStaffAction("theme.manage", z.object({ id: z.string().min(1).max(60) }), input, async (data, staff) => {
    await design.deleteLook(data, staff.id);
    return "Deleted.";
  });
}
