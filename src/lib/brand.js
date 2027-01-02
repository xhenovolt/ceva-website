import { z } from "zod";
import { safeHref } from "./blocks/fields";
import { AGAIN, CURRENCIES, PLACES } from "./campaign";

const picture = z.object({ id: z.string().min(1).max(60) }).nullable().default(null);

export const brandSchema = z.object({ logo: picture, icon: picture, showName: z.boolean().default(true) });

const UGANDA = 3 * 60 * 60 * 1000;
const when = z.union([
  z.literal("").transform(() => null),
  z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Choose a date and time, or leave it empty.").transform((v) => new Date(`${v}:00+03:00`).toISOString()),
]).default(null);

export const TONES = { accent: "Highlight", primary: "Main colour", donate: "Donate colour" };

/** An amount as people type it: 5,000,000 or 5 000 000. Empty means unknown. */
const amount = z.string().trim().default("").transform((v) => v.replace(/[,\s]/g, "")).refine((v) => /^\d{0,13}$/.test(v), "Write amounts as whole numbers, such as 5,000,000.").transform((v) => (v ? Number(v) : null));

/** What the announcement form sends. */
export const announcementForm = z.object({
  on: z.literal("on").optional().transform(Boolean),
  text: z.string().trim().max(160, "Keep the announcement under 160 characters."),
  linkLabel: z.string().trim().max(40, "Keep the link words under 40 characters."),
  link: z.string().trim().max(500),
  tone: z.enum(Object.keys(TONES)),
  from: when,
  until: when,
  where: z.enum(Object.keys(PLACES)).default("both"),
  again: z.enum(Object.keys(AGAIN)).default("visit"),
  details: z.string().trim().max(600, "Keep the explanation under 600 characters.").default(""),
  picture: z.string().max(60).default(""),
  target: amount,
  raised: amount,
  currency: z.enum(Object.keys(CURRENCIES)).default("UGX"),
}).superRefine((a, ctx) => {
  const say = (path, message) => ctx.addIssue({ code: "custom", path: [path], message });
  if (a.on && !a.text) say("text", "Write the announcement first.");
  if (a.link && !safeHref(a.link)) say("link", "That link does not look right. Start it with https:// or /");
  if (Boolean(a.link) !== Boolean(a.linkLabel)) say("link", "A link needs both its words and its address.");
  if (a.target === 0) say("target", "The target must be more than zero. Leave it empty if there is none.");
  if (a.raised !== null && !a.target) say("target", "Write the target too, so that the amount raised makes sense.");
  if (a.from && a.until && a.from >= a.until) say("until", "The end must be after the start.");
});

/** For a date and time box, in Uganda time. */
export const toBox = (iso) => (iso ? new Date(Date.parse(iso) + UGANDA).toISOString().slice(0, 16) : "");

/** Whether visitors see it now, and whether that will change by itself later. */
export function announcementNow(saved, now = Date.now()) {
  if (!saved?.on || !saved.text) return { show: false, changes: false };
  const from = saved.from ? Date.parse(saved.from) : -Infinity;
  const until = saved.until ? Date.parse(saved.until) : Infinity;
  return { show: now >= from && now < until, changes: now < from || (now < until && until !== Infinity) };
}
