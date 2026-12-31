import { AccessError, requireStaff } from "@/lib/auth/staff";
import { UserError } from "@/lib/errors";
import { MAX_UPLOAD_BYTES, toChoice } from "@/lib/media/rules";
import { saveUpload } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";

const fail = (status, message) => Response.json({ message }, { status });

/** Takes one file per request, so a dropped connection never loses the whole batch. */
export async function POST(request) {
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return fail(403, "Not allowed.");
    const staff = await requireStaff("media.upload");
    if (Number(request.headers.get("content-length") ?? Infinity) > MAX_UPLOAD_BYTES + 10_000) {
      return fail(413, "This file is too big. The limit is 20 MB.");
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string" || !file.size) return fail(400, "No file was received.");
    if (file.size > MAX_UPLOAD_BYTES) return fail(413, "This file is too big. The limit is 20 MB.");
    const folderId = form.get("folderId") || null;
    if (folderId && !(await prisma.folder.findUnique({ where: { id: String(folderId) } }))) {
      return fail(400, "That folder no longer exists.");
    }
    const media = await saveUpload({
      buffer: Buffer.from(await file.arrayBuffer()), filename: file.name, folderId, staffId: staff.id,
    });
    return Response.json(toChoice(media), { status: 201 });
  } catch (error) {
    if (error instanceof AccessError) return fail(error.status, error.message);
    if (error instanceof UserError) return fail(422, error.message);
    console.error("Upload failed:", error?.name, error?.code ?? "");
    return fail(500, "The upload failed. Please try again.");
  }
}
