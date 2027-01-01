import { revalidateTag } from "next/cache";
import { AccessError, requireStaff } from "@/lib/auth/staff";
import { UserError } from "@/lib/errors";
import { openPhoto, saveEdit, undoEdits } from "@/lib/media/edits";
import { toChoice } from "@/lib/media/rules";
import { can } from "@/lib/permissions";

/** The host refuses bigger requests than 4.5 MB. The editor makes its file smaller than this. */
const MAX_EDIT = 4_300_000;
const fail = (status, message) => Response.json({ message }, { status });
const fromHere = (request) => { const origin = request.headers.get("origin"); return origin && URL.canParse(origin) && new URL(origin).host === request.headers.get("host"); };

async function answer(permission, run) {
  try {
    return await run(await requireStaff(permission));
  } catch (error) {
    if (error instanceof AccessError) return fail(error.status, error.message);
    if (error instanceof UserError) return fail(422, error.message);
    console.error("Photo edit failed:", error?.name, error?.code ?? "");
    return fail(500, "Something went wrong. Nothing was saved. Please try again.");
  }
}
/** Pages show the new look at once. */
const saved = (media) => { revalidateTag("media", { expire: 0 }); return Response.json(toChoice(media)); };

/** The full photo, for the editor. `?original=1` gives it as it was uploaded. */
export async function GET(request, { params }) {
  return answer("media.upload", async (staff) => {
    const { body, mimeType, edited } = await openPhoto({ id: (await params).id, original: new URL(request.url).searchParams.has("original") });
    return new Response(body, { headers: { "Content-Type": mimeType, "X-Photo-Edited": edited ? "1" : "0", "X-Photo-Replace": can(staff.role, "media.manage") ? "1" : "0", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" } });
  });
}

export async function POST(request, { params }) {
  if (!fromHere(request)) return fail(403, "Not allowed.");
  return answer("media.upload", async (staff) => {
    if (Number(request.headers.get("content-length") ?? Infinity) > MAX_EDIT + 10_000) return fail(413, "This photo is too big to save. Make it smaller first.");
    const form = await request.formData();
    const file = form.get("file"), as = form.get("as");
    if (!file || typeof file === "string" || !file.size || !["same", "new"].includes(as)) return fail(400, "No photo was received.");
    return saved(await saveEdit({ id: (await params).id, buffer: Buffer.from(await file.arrayBuffer()), as }, staff));
  });
}

/** Goes back to the original. */
export async function DELETE(request, { params }) {
  if (!fromHere(request)) return fail(403, "Not allowed.");
  return answer("media.manage", async (staff) => saved(await undoEdits({ id: (await params).id }, staff)));
}
