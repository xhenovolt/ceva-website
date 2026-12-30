import { z } from "zod";
import { hasOptions, KINDS, maxLength, TRAP } from "./kinds";

/** Rules shared by the form editor, the public form and the server. No server code here. */

const field = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]{1,40}$/),
  kind: z.enum(Object.keys(KINDS)),
  label: z.string().trim().min(1, "Every question needs its words.").max(200, "Keep each question under 200 characters."),
  help: z.string().trim().max(300, "Keep the help text under 300 characters.").default(""),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1, "Fill in or remove the empty choices.").max(120, "Keep each choice under 120 characters.")).max(20, "A question can have up to 20 choices.").default([]),
}).superRefine((f, ctx) => {
  if (!hasOptions(f.kind)) return;
  if (f.options.length < 2) ctx.addIssue({ code: "custom", message: `Give “${f.label}” at least two choices.` });
  if (new Set(f.options).size !== f.options.length) ctx.addIssue({ code: "custom", message: `“${f.label}” has the same choice twice.` });
}).transform((f) => (hasOptions(f.kind) ? f : { ...f, options: [] }));

export const formSchema = z.object({
  name: z.string().trim().min(2, "Give the form a name.").max(80, "Keep the name under 80 characters."),
  fields: z.array(field).min(1, "Add at least one question.").max(30, "A form can have up to 30 questions.")
    .refine((all) => new Set(all.map((f) => f.id)).size === all.length, "Two questions share an id. Remove one and add it again."),
  settings: z.object({
    why: z.string().trim().min(10, "Say why CEVA asks for these details. People have a right to know.").max(600, "Keep the reason under 600 characters."),
    button: z.string().trim().min(1, "Write the words on the button.").max(40, "Keep the button under 40 characters."),
    thanks: z.string().trim().min(2, "Write a thank-you message.").max(400, "Keep the thank-you message under 400 characters."),
  }),
});

const q = (id, kind, label, more) => ({ id, kind, label, help: "", required: false, options: [], ...more });
const NAME = q("name", "shortText", "Your name", { required: true });
const EMAIL = q("email", "email", "Email address", { help: "Give an email address or a phone number, so that CEVA can reply." });
const PHONE = q("phone", "phone", "Phone number");

/** Starting points. Nothing is live until someone checks and publishes it. */
export const STARTERS = {
  contact: {
    name: "Contact CEVA",
    fields: [NAME, EMAIL, PHONE, q("message", "longText", "Your message", { required: true })],
    settings: { why: "CEVA uses these details only to read and answer your message.", button: "Send message", thanks: "Thank you. CEVA has received your message." },
  },
  volunteer: {
    name: "Volunteer with CEVA",
    fields: [NAME, EMAIL, PHONE,
      q("work", "several", "Which work interests you?", { options: ["Advocacy", "Youth and women", "Vulnerable children and women", "Ending violence against women", "Savings and loans", "Environment and water"] }),
      q("about", "longText", "What would you like to offer?", { required: true })],
    settings: { why: "CEVA uses these details only to contact you about volunteering.", button: "Send", thanks: "Thank you. CEVA has received your details." },
  },
  story: {
    name: "Share your story",
    fields: [NAME, EMAIL, PHONE,
      q("story", "longText", "Your story", { required: true, help: "Please do not give the full names, schools or homes of children." }),
      q("use", "choice", "May CEVA publish your words?", { required: true, options: ["Yes, with my name", "Yes, without my name", "No, this is only for CEVA to read"] }),
      q("adult", "tick", "I am 18 or older, and this is my own story", { required: true })],
    settings: { why: "CEVA reads every story privately first, and publishes it only in the way you choose here.", button: "Send my story", thanks: "Thank you for trusting CEVA with your story." },
  },
  blank: {
    name: "New form", fields: [NAME],
    settings: { why: "", button: "Send", thanks: "Thank you. CEVA has received your answers." },
  },
};

/** Checks what a visitor sent against the questions. Returns the answers with their questions, or the first problem. */
export function readAnswers(fields, data) {
  const answers = [];
  const fail = (f, message) => ({ problem: { field: f.id, message } });
  for (const f of fields) {
    const sent = data.getAll(f.id).filter((v) => typeof v === "string").map((v) => v.replace(/\r\n/g, "\n").replace(/\u0000/g, "").trim()).filter(Boolean);
    let value = sent[0] ?? "";
    if (f.kind === "several") value = f.options.filter((option) => sent.includes(option));
    if (f.kind === "tick") value = sent.length ? "Yes" : "";
    if (!value.length) {
      if (f.required) return fail(f, f.kind === "tick" ? `Please tick “${f.label}”.` : `Please answer “${f.label}”.`);
      if (f.kind === "tick") value = "No"; else continue;
    }
    const limit = maxLength(f.kind);
    if (limit && value.length > limit) return fail(f, `“${f.label}” is too long. The limit is ${limit} characters.`);
    if (f.kind === "email" && !z.email().safeParse(value).success) return fail(f, "Please check the email address.");
    if (f.kind === "phone" && !/^\+?[\d ()-]{6,30}$/.test(value)) return fail(f, "Please check the phone number. Use numbers only, for example +256 700 000000.");
    if (f.kind === "date" && !z.iso.date().safeParse(value).success) return fail(f, "Please check the date.");
    if (f.kind === "choice" && !f.options.includes(value)) return fail(f, `Please choose one answer for “${f.label}”.`);
    answers.push({ id: f.id, kind: f.kind, label: f.label, value });
  }
  if (!answers.length) return { problem: { field: fields[0].id, message: "Please fill in the form first." } };
  return { answers };
}

/** Suspicious messages are kept apart for staff to check, never thrown away. */
export function looksLikeSpam(data, answers) {
  if (data.get(TRAP)) return true;
  const took = Number(data.get("took"));
  if (data.has("took") && took >= 0 && took < 2500) return true;
  const words = answers.flatMap((a) => a.value).join(" ");
  return (words.match(/https?:\/\/|www\.|\[url/gi) ?? []).length > 3;
}

/** A cell that a spreadsheet will show as text, never run as a formula. */
function cell(value) {
  let text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text) && !/^\+[\d ()-]+$/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** @param {{ createdAt: Date, form: { name: string }, data: { answers: object[] } }[]} submissions */
export function toCsv(submissions, showTime) {
  const labels = [...new Set(submissions.flatMap((s) => s.data.answers.map((a) => a.label)))];
  const rows = submissions.map((s) => {
    const byLabel = new Map(s.data.answers.map((a) => [a.label, a.value]));
    return [showTime(s.createdAt), s.form.name, ...labels.map((label) => byLabel.get(label))];
  });
  // The first character tells Excel that the file is UTF-8.
  return `\uFEFF${[["Received", "Form", ...labels], ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
