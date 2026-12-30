import Link from "next/link";
import { closeForm, createForm, deleteForm } from "@/app/admin/(panel)/forms/actions";
import { STARTERS } from "@/lib/forms/rules";
import { ActionForm } from "./fields";

const ABOUT = {
  contact: "Name, how to reply, and a message.",
  volunteer: "Who wants to help, and with which work.",
  story: "A story in someone’s own words, with their choice about publishing it.",
  blank: "One question to start from.",
};

export function FormList({ forms }) {
  if (!forms.length) return <p>No forms yet.</p>;
  return (
    <ul className="divide-y divide-slate-300 border-y border-slate-300">
      {forms.map((form) => {
        const count = form._count.submissions;
        return (
          <li key={form.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-3">
            <div>
              <p className="font-semibold">{form.name}</p>
              <p className="text-sm">{form.active ? "Open" : "Closed"} · {count === 1 ? "1 message" : `${count} messages`}</p>
            </div>
            <div className="flex flex-wrap items-start gap-x-5 gap-y-2">
              <Link href={`/admin/forms/${form.id}`} className="py-2 font-semibold text-blue-800 underline">Edit<span className="sr-only"> {form.name}</span></Link>
              <Link href={`/admin/inbox?view=all&form=${form.id}`} className="py-2 text-blue-800 underline">Messages<span className="sr-only"> from {form.name}</span></Link>
              <ActionForm action={form.active ? closeForm : deleteForm} submit={form.active ? "Close" : "Delete"} className="space-y-2"><input type="hidden" name="id" value={form.id} /></ActionForm>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function NewForm() {
  return (
    <section className="max-w-2xl">
      <h2 className="mb-3 text-xl font-bold">Add a form</h2>
      <ActionForm action={createForm} submit="Create and open">
        <fieldset>
          <legend className="font-semibold">Start from</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {Object.entries(STARTERS).map(([key, starter], i) => (
              <label key={key} className="flex cursor-pointer gap-3 rounded border border-slate-400 bg-white p-3 has-checked:border-blue-800 has-checked:bg-blue-50">
                <input suppressHydrationWarning type="radio" name="starter" value={key} defaultChecked={i === 0} className="mt-1 h-4 w-4 accent-blue-800" />
                <span><span className="block font-semibold">{starter.name}</span><span className="text-sm">{ABOUT[key]}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </ActionForm>
      <p className="mt-4 text-sm text-slate-600">To show it, publish the form, then open a page, add the block called Form, and choose it from the list.</p>
    </section>
  );
}
