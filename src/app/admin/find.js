"use server";

import { z } from "zod";
import { runStaffAction } from "@/lib/admin/action";
import { findAnything } from "@/lib/admin/find";

const schema = z.object({ typed: z.string().trim().min(2).max(80) });

/** Search for the bar at the top of every admin screen. */
export async function find(typed) {
  return runStaffAction("admin.view", schema, { typed }, async (input, staff) => ({ groups: await findAnything(input.typed, staff.role) }));
}
