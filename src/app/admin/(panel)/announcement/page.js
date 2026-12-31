import { ActionForm, Field } from "@/components/admin/fields";
import { inputClass } from "@/components/admin/styles";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { TONES, toBox } from "@/lib/brand";
import { prisma } from "@/lib/prisma";
import { saveAnnouncement } from "./actions";

export const metadata = { title: "Announcement" };
export const instant = false;

export default async function AnnouncementPage() {
  await requirePageStaff("content.publish");
  const saved = (await prisma.setting.findUnique({ where: { key: "announcement" } }))?.value ?? {};
  return (
    <div className="space-y-6">
      <PageHead title="Announcement">One short message across the top of every page. Use it for an event, a closure or an urgent appeal.</PageHead>
      <div className="adm-card max-w-2xl">
      <ActionForm action={saveAnnouncement} submit="Save announcement">
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input suppressHydrationWarning type="checkbox" name="on" defaultChecked={saved.on} className="h-5 w-5 accent-brand" />Show the announcement
        </label>
        <Field label="Message" help="Up to 160 characters." name="text" defaultValue={saved.text ?? ""} maxLength={160} />
        <Field label="Link words" help="Optional. For example: Read more" name="linkLabel" defaultValue={saved.linkLabel ?? ""} maxLength={40} />
        <Field label="Link address" help="Optional. For example /contact or https://…" name="link" defaultValue={saved.link ?? ""} maxLength={500} />
        <Field label="Colour" name="tone">
          <select suppressHydrationWarning id="tone" name="tone" defaultValue={saved.tone ?? "accent"} className={inputClass}>
            {Object.entries(TONES).map(([value, words]) => <option key={value} value={value}>{words}</option>)}
          </select>
        </Field>
        <Field label="Start" help="Optional. Uganda time. Leave empty to start now." name="from" type="datetime-local" defaultValue={toBox(saved.from)} />
        <Field label="End" help="Optional. Uganda time. Leave empty to keep it until you turn it off." name="until" type="datetime-local" defaultValue={toBox(saved.until)} />
      </ActionForm>
      </div>
    </div>
  );
}
