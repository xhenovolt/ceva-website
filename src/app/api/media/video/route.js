import { z } from "zod";
import { AccessError, requireStaff } from "@/lib/auth/staff";
import { UserError } from "@/lib/errors";
import { MAX_VIDEO_BYTES, toChoice } from "@/lib/media/rules";
import { finishVideo, startVideo } from "@/lib/media/store";

const fail = (status, message) => Response.json({ message }, { status });
const edge = z.number().int().min(1).max(10_000).nullable().catch(null);
const steps = z.discriminatedUnion("step", [
  z.object({ step: z.literal("start"), size: z.number().int().positive().max(MAX_VIDEO_BYTES, "This video is too big. The limit is 60 MB. Shorten it, or put it on YouTube and paste the address.") }),
  z.object({ step: z.literal("finish"), id: z.uuid(), filename: z.string().max(300), folderId: z.string().max(60).nullish(), width: edge, height: edge }),
]);

/**
 * Videos are too big to pass through the website, so the browser sends them straight to the
 * bucket. "start" gives a short-lived place for one file, and "finish" checks it and adds it to the library.
 */
export async function POST(request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return fail(403, "Not allowed.");
    const staff = await requireStaff("media.upload");
    const input = steps.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail(400, input.error.issues[0].message);
    if (input.data.step === "start") return Response.json(await startVideo());
    return Response.json(toChoice(await finishVideo(input.data, staff.id)), { status: 201 });
  } catch (error) {
    if (error instanceof AccessError) return fail(error.status, error.message);
    if (error instanceof UserError) return fail(422, error.message);
    console.error("Video upload failed:", error?.name, error?.code ?? "");
    return fail(500, "The upload failed. Please try again.");
  }
}
