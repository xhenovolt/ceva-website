"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import * as design from "@/lib/design";
import { menuSchemas } from "@/lib/menu";

const base = z.iso.datetime().nullable();
const input = z.discriminatedUnion("location", Object.entries(menuSchemas).map(([location, menu]) => z.object({ location: z.literal(location), menu, base })));

export async function publishMenu(data) {
  return runStaffAction("menu.manage", input, data, async (valid, staff) => {
    const saved = await design.publishMenu(valid, staff.id);
    updateTag("menu");
    return { message: `Published. The ${valid.location} menu has changed on every page.`, base: saved };
  });
}
