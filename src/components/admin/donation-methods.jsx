"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { deleteDonation, hideDonation, saveDonation, showDonation } from "@/app/admin/(panel)/donations/actions";
import { KINDS } from "@/lib/donation-rules";
import { Field, Notice } from "./fields";
import { buttonClass, quietButton } from "./styles";

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Kampala" });

/** Sends a form with the password. What was typed stays after a mistake, but the password never does. */
function useSend(action) {
  const [state, setState] = useState(null);
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();
  const send = (input, then) => start(async () => {
    const result = await action({ ...input, password }).catch(() => ({ ok: false, message: "We could not reach the website. Check your connection and try again." }));
    setPassword("");
    setState(result);
    if (result.ok) then?.();
  });
  return { state, password, setPassword, pending, send };
}

function Password({ form }) {
  return <Field id={useId()} label="Your password" type="password" autoComplete="current-password" required maxLength={200} value={form.password} onChange={(e) => form.setPassword(e.target.value)} />;
}

function EditForm({ kind, method }) {
  const { fields, label: kindLabel } = KINDS[kind];
  const empty = { label: kindLabel, details: Object.fromEntries(Object.keys(fields).map((name) => [name, ""])) };
  const [values, setValues] = useState(method ? { label: method.label, details: { ...empty.details, ...method.details } } : empty);
  const form = useSend(saveDonation);
  const id = useId();
  return (
    <form className="max-w-xl space-y-4 pt-4" autoComplete="off" onSubmit={(e) => { e.preventDefault(); form.send({ kind, id: method?.id ?? null, base: method?.base ?? null, ...values }, () => { if (!method) setValues(empty); }); }}>
      <Field id={`${id}-label`} label="Name visitors see" help="For example: Bank transfer in shillings" required maxLength={80} value={values.label} onChange={(e) => setValues({ ...values, label: e.target.value })} />
      {Object.entries(fields).map(([name, f]) => (
        <Field key={name} id={`${id}-${name}`} label={f.label} help={f.help} spellCheck={false} value={values.details[name]} onChange={(e) => setValues({ ...values, details: { ...values.details, [name]: e.target.value } })} />
      ))}
      {method?.shown && <p className="font-semibold">Saving a change takes these details off the website until they are checked again.</p>}
      <Password form={form} />
      <Notice state={form.state} />
      <button className={buttonClass} disabled={form.pending}>{form.pending ? "Saving…" : "Save"}</button>
    </form>
  );
}

function ShowForm({ method }) {
  const [checked, setChecked] = useState(false);
  const form = useSend(showDonation);
  return (
    <form className="max-w-xl space-y-4 pt-4" onSubmit={(e) => { e.preventDefault(); form.send({ id: method.id, base: method.base, checked }); }}>
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-5 shrink-0" checked={checked} onChange={(e) => setChecked(e.target.checked)} required />
        <span>I compared every detail above with {method.kind === "bank" ? "a bank statement or a letter from the bank" : "CEVA’s own PayPal account"}, and they match.</span>
      </label>
      <Password form={form} />
      <Notice state={form.state} />
      <button className={buttonClass} disabled={form.pending}>{form.pending ? "Please wait…" : "Show on the website"}</button>
    </form>
  );
}

function SimpleForm({ method, action, button }) {
  const form = useSend(action);
  return (
    <form className="max-w-xl space-y-4 pt-4" onSubmit={(e) => { e.preventDefault(); form.send({ id: method.id, base: method.base }); }}>
      <Password form={form} />
      <Notice state={form.state} />
      <button className={quietButton} disabled={form.pending}>{form.pending ? "Please wait…" : button}</button>
    </form>
  );
}

function Part({ title, children }) {
  return <details className="border-t border-slate-300 py-3"><summary className="min-h-6 cursor-pointer font-semibold text-blue-800">{title}</summary>{children}</details>;
}

function Method({ method }) {
  const { fields } = KINDS[method.kind];
  return (
    <section aria-labelledby={`m-${method.id}`} className="border border-slate-300 bg-white p-4">
      <h2 id={`m-${method.id}`} className="text-xl font-bold">{method.label}</h2>
      <p className={method.shown ? "font-semibold text-green-800" : "font-semibold text-amber-800"}>
        {method.shown ? `On the website. Checked${method.checkedBy ? ` by ${method.checkedBy}` : ""} on ${when.format(new Date(method.checkedAt))}.` : "Not on the website."}
      </p>
      <dl className="my-4 grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
        {Object.entries(fields).map(([name, f]) => (
          <div key={name} className="contents"><dt className="text-slate-600">{f.label}</dt><dd className="break-all font-semibold">{method.details[name] || "Not given"}</dd></div>
        ))}
      </dl>
      {method.shown ? <Part title="Take off the website"><SimpleForm method={method} action={hideDonation} button="Take off the website" /></Part>
        : <Part title="Check and show on the website"><ShowForm method={method} /></Part>}
      <Part title="Edit"><EditForm kind={method.kind} method={method} /></Part>
      {!method.shown && <Part title="Delete"><SimpleForm method={method} action={deleteDonation} button="Delete for good" /></Part>}
    </section>
  );
}

export function DonationMethods({ methods }) {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-2">
        <h1 className="text-3xl font-bold">Donations</h1>
        <p>Visitors see these wherever a page has the block called Ways to give. Only Super Admins can change them, and every change is logged.</p>
        <p>Each change needs your password. If you sign in with Google, <Link href="/admin/set-password" className="text-blue-800 underline">set a password</Link> first.</p>
      </div>
      {!methods.length && <p className="font-semibold">Nothing has been added yet.</p>}
      {methods.map((method) => <Method key={method.id} method={method} />)}
      <div>
        {Object.entries(KINDS).map(([kind, { label }]) => <Part key={kind} title={kind === "bank" ? "Add a bank account" : `Add ${label}`}><EditForm kind={kind} /></Part>)}
      </div>
    </div>
  );
}
