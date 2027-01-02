import { z } from "zod";
import { AccessError, requireStaff } from "@/lib/auth/staff";
import { UserError } from "@/lib/errors";
import { MAX_UPLOAD_BYTES, MAX_VIDEO_BYTES, toChoice } from "@/lib/media/rules";
import { finishFile, startFile } from "@/lib/media/store";

const fail = (status, message) => Response.json({ message }, { status });
const edge = z.number().int().min(1).max(10_000).nullable().catch(null);
/** A still from the video as a data address. Without a good one the video is kept all the same. */
const cover = z.string().max(2_000_000).regex(/^data:image\/(jpeg|webp|png);base64,/).nullish().catch(null);
const kind = z.enum(["video", "file"]);
const steps = z.discriminatedUnion("step", [
  z.object({ step: z.literal("start"), kind, size: z.number().int().positive() }),
  z.object({ step: z.literal("finish"), kind, id: z.uuid(), filename: z.string().max(300), folderId: z.string().max(60).nullish(), width: edge, height: edge, cover }),
]);

/**
 * Videos and big files are too big to pass through the website, so the browser sends them straight to the
 * bucket. "start" gives a short-lived place for one file, and "finish" checks it and adds it to the library.
 */
export async function POST(request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return fail(403, "Not allowed.");
    const staff = await requireStaff("media.upload");
    const input = steps.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail(400, input.error.issues[0].message);
    const film = input.data.kind === "video";
    if (input.data.step === "start") {
      if (input.data.size > (film ? MAX_VIDEO_BYTES : MAX_UPLOAD_BYTES)) return fail(413, `This file is too big. The limit is ${film ? 60 : 20} MB.`);
      return Response.json(await startFile(input.data.kind));
    }
    return Response.json(toChoice(await finishFile(input.data, staff.id)), { status: 201 });
  } catch (error) {
    if (error instanceof AccessError) return fail(error.status, error.message);
    if (error instanceof UserError) return fail(422, error.message);
    console.error("Big upload failed:", error?.name, error?.code ?? "");
    return fail(500, "The upload failed. Please try again.");
  }
}
