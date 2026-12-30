import { saveSettings } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/fields";
import { requirePageStaff } from "@/lib/admin/page";
import { prisma } from "@/lib/prisma";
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
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function SettingsPage() {
  await requirePageStaff("settings.manage");
  const saved = await prisma.setting.findUnique({ where: { key: "site" } });
  const values = siteSettingsSchema.safeParse(saved?.value ?? {}).data ?? {};
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Site settings</h1>
      <div className="max-w-xl">
        <ActionForm action={saveSettings} submit="Save settings">
          {FIELDS.map(([name, label, help, type]) => (
            <Field key={name} name={name} label={label} help={help} type={type} defaultValue={values[name] ?? ""} />
          ))}
        </ActionForm>
      </div>
    </>
  );
}
