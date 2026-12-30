"use server";

import { updateTag } from "next/cache";
import { runStaffAction } from "@/lib/admin/action";
import { brandSchema } from "@/lib/brand";
import { saveSetting } from "@/lib/design";
import { UserError } from "@/lib/errors";
import { isPublic, whyPrivate } from "@/lib/media/rules";
import { prisma } from "@/lib/prisma";

export async function publishBrand(input) {
  return runStaffAction("theme.manage", brandSchema, input, async (value, staff) => {
    const files = await prisma.media.findMany({ where: { id: { in: [value.logo?.id, value.icon?.id].filter(Boolean) } } });
    for (const [part, words] of [["logo", "logo"], ["icon", "browser icon"]]) {
      if (!value[part]) continue;
      const file = files.find((f) => f.id === value[part].id);
      if (!file || !file.mimeType.startsWith("image/")) throw new UserError(`The ${words} is no longer in the library. Choose another picture.`);
      if (!isPublic(file)) throw new UserError(`The ${words} is still private. ${whyPrivate(file)} Open it in the media library first.`);
    }
    await saveSetting("brand", value, "Changed the logo or browser icon", staff.id);
    updateTag("brand");
    return "Published. The change is on every page.";
  });
}
