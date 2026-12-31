import { z } from "zod";

const words = (label, max, required = true) => {
  const text = z.string({ error: `${label} is empty.` }).trim().max(max, `${label} is too long.`);
  return required ? text.min(1, `${label} is empty.`) : text.default("");
};
const currency = z.string({ error: "Currency is empty." }).trim().toUpperCase().regex(/^[A-Z]{3}$/, "Write the currency as three letters, for example UGX or USD.");

const PAYPAL_HOSTS = new Set(["paypal.com", "www.paypal.com", "paypal.me", "www.paypal.me"]);

/** The payment page for a PayPal email address or link, or null if it is neither. */
export function paypalUrl(account, code) {
  if (z.email().safeParse(account).success) {
    return `https://www.paypal.com/donate/?${new URLSearchParams({ business: account, currency_code: code })}`;
  }
  if (!URL.canParse(account)) return null;
  const url = new URL(account);
  return url.protocol === "https:" && !url.username && !url.port && PAYPAL_HOSTS.has(url.hostname) ? url.href : null;
}

/** Ways to give. The key is stored with each one, so never rename it. `copy` gives visitors a copy button. */
export const KINDS = {
  bank: {
    label: "Bank account",
    fields: {
      bank: { label: "Bank", schema: words("Bank", 120) },
      branch: { label: "Branch", help: "Optional", schema: words("Branch", 120, false) },
      accountName: { label: "Account name", help: "Exactly as the bank writes it.", copy: true, schema: words("Account name", 120) },
      accountNumber: { label: "Account number", copy: true, schema: z.string({ error: "Account number is empty." }).trim().regex(/^[A-Za-z0-9][A-Za-z0-9 -]{3,38}[A-Za-z0-9]$/, "The account number can have only letters, numbers, spaces and dashes.") },
      currency: { label: "Currency", help: "Three letters, for example UGX or USD.", schema: currency },
      swift: { label: "SWIFT code", help: "Optional. People abroad need it.", copy: true, schema: z.string().trim().toUpperCase().regex(/^([A-Z0-9]{8}([A-Z0-9]{3})?)?$/, "A SWIFT code has 8 or 11 letters and numbers.").default("") },
    },
  },
  paypal: {
    label: "PayPal",
    fields: {
      account: { label: "PayPal email address or donation link", help: "Links must start with https://www.paypal.com/ or https://paypal.me/", schema: words("PayPal email address or link", 500).refine((v) => paypalUrl(v, "USD"), "Enter the PayPal email address, or a link that starts with https://www.paypal.com/ or https://paypal.me/") },
      currency: { label: "Currency", help: "Three letters, for example USD.", schema: currency },
    },
  },
};

const detailsOf = (kind) => z.object(Object.fromEntries(Object.entries(KINDS[kind].fields).map(([name, f]) => [name, f.schema])));
export const DETAILS = { bank: detailsOf("bank"), paypal: detailsOf("paypal") };

const common = {
  id: z.string().max(60).nullable().default(null),
  base: z.iso.datetime().nullable().default(null),
  label: words("Name", 80),
  password: z.string().min(1, "Enter your password.").max(200),
};
export const methodSchema = z.discriminatedUnion("kind", Object.keys(KINDS).map((kind) => z.object({ ...common, kind: z.literal(kind), details: DETAILS[kind] })));

/** Enough to recognise a value in the activity log without repeating it. */
export const mask = (value) => (!value ? "nothing" : value.length > 8 ? `…${value.slice(-4)}` : "a short value");
