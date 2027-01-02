import { ActionForm, Field } from "@/components/admin/fields";
import { CampaignPicture } from "@/components/admin/campaign-picture";
import { inputClass } from "@/components/admin/styles";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { TONES, toBox } from "@/lib/brand";
import { AGAIN, CURRENCIES, PLACES } from "@/lib/campaign";
import { loadMedia } from "@/lib/pages";
import { prisma } from "@/lib/prisma";
import { saveAnnouncement } from "./actions";

export const metadata = { title: "Campaign" };
export const instant = false;

export default async function AnnouncementPage() {
  await requirePageStaff("content.publish");
  const saved = (await prisma.setting.findUnique({ where: { key: "announcement" } }))?.value ?? {};
  const picture = saved.picture ? (await loadMedia([saved.picture], { publicOnly: false })).get(saved.picture) ?? null : null;
  const choose = (name, label, choices, start) => (
    <Field label={label} name={name}>
      <select suppressHydrationWarning id={name} name={name} defaultValue={saved[name] ?? start} className={inputClass}>
        {Object.entries(choices).map(([value, words]) => <option key={value} value={value}>{words}</option>)}
      </select>
    </Field>
  );
  return (
    <div className="space-y-6">
      <PageHead title="Campaign">An appeal, an event or other news that every visitor should see: in a pop-up when they open the website, in a bar at the top, or both.</PageHead>
      <div className="adm-card max-w-2xl">
      <ActionForm action={saveAnnouncement} submit="Save campaign">
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input suppressHydrationWarning type="checkbox" name="on" defaultChecked={saved.on} className="h-5 w-5 accent-brand" />Show the campaign
        </label>
        {choose("where", "Where it shows", PLACES, "both")}
        {choose("again", "How often the same person sees the pop-up", AGAIN, "visit")}
        <Field label="Message" help="Up to 160 characters. In the pop-up, this is the heading." name="text" defaultValue={saved.text ?? ""} maxLength={160} />
        <Field label="More about it, in the pop-up" help="Optional. Say who it helps and what the money pays for." name="details">
          <textarea suppressHydrationWarning id="details" name="details" rows={4} maxLength={600} defaultValue={saved.details ?? ""} className={inputClass} />
        </Field>
        <CampaignPicture key={picture?.v ?? "none"} start={picture} />
        <fieldset className="space-y-4 rounded-lg border border-line p-4">
          <legend className="px-1 font-semibold">Money (optional)</legend>
          <Field label="Target" help="How much CEVA hopes to raise. Whole numbers, such as 5,000,000." name="target" inputMode="numeric" maxLength={20} defaultValue={saved.target?.toLocaleString("en-US") ?? ""} />
          <Field label="Raised so far" help="Leave it empty to show only the target. Update it as gifts come in: the website cannot count them." name="raised" inputMode="numeric" maxLength={20} defaultValue={saved.raised?.toLocaleString("en-US") ?? ""} />
          {choose("currency", "Currency", CURRENCIES, "UGX")}
        </fieldset>
        <Field label="Link words" help="Optional. For example: Read more" name="linkLabel" defaultValue={saved.linkLabel ?? ""} maxLength={40} />
        <Field label="Link address" help="Optional. For example /contact or https://… The pop-up also has a Donate button." name="link" defaultValue={saved.link ?? ""} maxLength={500} />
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
