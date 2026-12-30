import { audit } from "@/lib/audit";
import { AccessError, requireStaff } from "@/lib/auth/staff";
import { toCsv } from "@/lib/forms/rules";
import { VIEWS } from "@/lib/forms/store";
import { prisma } from "@/lib/prisma";

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

/** All messages except spam and trash. Admins only, and every download is logged. */
export async function GET(request) {
  let staff;
  try {
    staff = await requireStaff("personal-data.manage");
  } catch (error) {
    if (error instanceof AccessError) return Response.json({ message: error.message }, { status: error.status });
    throw error;
  }
  const formId = new URL(request.url).searchParams.get("form");
  const messages = await prisma.submission.findMany({
    where: { ...VIEWS.all.where, ...(formId && { formId }) }, include: { form: { select: { name: true } } }, orderBy: { createdAt: "desc" },
  });
  await audit({ staffId: staff.id, action: "export", entityType: "submission", summary: `Downloaded ${messages.length} messages` });
  return new Response(toCsv(messages, (date) => time.format(date)), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="ceva-messages.csv"', "Cache-Control": "no-store" },
  });
}
