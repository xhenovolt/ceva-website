import { saveSettings } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/fields";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { prisma } from "@/lib/prisma";
import { NOTICE } from "@/lib/visits/choice";
import { siteSettingsSchema } from "@/lib/settings";

export const metadata = { title: "Site settings" };

const FIELDS = [
  ["phone", "Phone number", "Include the country code, for example +256 700 000000.", "tel"],
  ["whatsapp", "WhatsApp number", "Leave empty if you do not use WhatsApp.", "tel"],
  ["email", "Public email address", null, "email"],
  ["address", "Office address", "Write it as you want visitors to read it.", "text"],
  ["poBox", "P.O. Box", null, "text"],
  ["officeHours", "Office hours", "For example: Monday to Friday, 8am to 5pm.", "text"],
  ["registrationNumber", "Registration number", null, "text"],
  ["facebook", "Facebook page", "Paste the full link, starting with https://", "url"],
  ["youtube", "YouTube channel", "Paste the full link, starting with https://", "url"],
  ["cookieNotice", "Words of the cookie notice", `Leave empty to use: “${NOTICE}”`, "text"],
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function SettingsPage() {
  await requirePageStaff("settings.manage");
  const saved = await prisma.setting.findUnique({ where: { key: "site" } });
  const values = siteSettingsSchema.safeParse(saved?.value ?? {}).data ?? {};
  return (
    <div className="space-y-6">
      <PageHead title="Site settings" />
      <div className="adm-card max-w-2xl">
        <ActionForm action={saveSettings} submit="Save settings">
          {FIELDS.map(([name, label, help, type]) => (
            <Field key={name} name={name} label={label} help={help} type={type} defaultValue={values[name] ?? ""} />
          ))}
        </ActionForm>
      </div>
    </div>
  );
}
