import { z } from "zod";

const text = (max) => z.string().trim().max(max, `Please keep this under ${max} characters.`).default("");
const phone = z
  .string()
  .trim()
  .regex(/^(\+[0-9 ]{9,18})?$/, "Start phone numbers with +, for example +256 700 000000.")
  .default("");
const link = z
  .union([z.literal(""), z.url({ protocol: /^https$/, message: "Links must start with https://" })])
  .default("");

export const siteSettingsSchema = z.object({
  phone,
  whatsapp: phone,
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]).default(""),
  address: text(300),
  poBox: text(60),
  officeHours: text(200),
  registrationNumber: text(60),
  facebook: link,
  youtube: link,
  cookieNotice: text(400),
});
