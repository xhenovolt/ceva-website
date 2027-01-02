"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { MAX_MAP_ZOOM, MIN_ZOOM } from "@/lib/blocks/map";
import { moveMap } from "@/lib/maps";

const id = z.string().min(1).max(80);
const spot = z.object({ lat: z.number().min(-85).max(85), lng: z.number().min(-180).max(180), zoom: z.number().min(MIN_ZOOM).max(MAX_MAP_ZOOM), name: z.string().trim().max(120), pin: z.boolean() });

/** Visitors see the new place at once, so this needs the right to publish. */
export async function saveMap(input) {
  return runStaffAction("content.publish", z.object({ pageId: id, blockId: id, spot }), input, async (data, staff) => {
    const live = await moveMap(data, staff.id);
    updateTag("pages");
    revalidatePath("/admin/map");
    return { message: live ? "Saved. Visitors see the new place now." : "Saved. Visitors see it once the page is published." };
  });
}
