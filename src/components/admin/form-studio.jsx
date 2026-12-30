"use client";

import { useState } from "react";
import { publishForm } from "@/app/admin/(panel)/forms/actions";
import { FormView } from "@/components/blocks/form-view";
import { hasOptions, KINDS } from "@/lib/forms/kinds";
import { inputClass } from "./fields";
import { attempt, HistoryList, quietButton, StudioBar, useUnsaved } from "./studio";

const small = `${quietButton} min-w-11 text-sm`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const newQuestion = () => ({ id: crypto.randomUUID(), kind: "shortText", label: "", help: "", required: false, options: [] });
/** People leave empty lines between choices while they type. */
const tidy = (form) => ({ ...form, fields: form.fields.map((f) => ({ ...f, options: hasOptions(f.kind) ? f.options.map((o) => o.trim()).filter(Boolean) : [] })) });

function Box({ label, help, long, ...props }) {
  const Tag = long ? "textarea" : "input";
  return (
    <label className="block font-semibold">{label}
      {help && <span className="block text-sm font-normal text-slate-600">{help}</span>}
      <Tag suppressHydrationWarning {...props} rows={long} className={`${inputClass} font-normal`} />
    </label>
  );
}

function QuestionEditor({ f, i, count, onChange, onMove, onRemove }) {
  const name = f.label || `question ${i + 1}`;
  const set = (part) => onChange({ ...f, ...part });
  const mover = (label, sign, by, off) => (
    <button type="button" className={small} aria-disabled={off} aria-label={`Move ${name} ${label}`} onClick={() => { if (!off) onMove(by); }}>{sign}</button>
  );
  return (
    <li className="space-y-3 py-5">
      <Box label={`Question ${i + 1}`} value={f.label} maxLength={200} onChange={(e) => set({ label: e.target.value })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block font-semibold">Kind of answer
          <select suppressHydrationWarning value={f.kind} onChange={(e) => set({ kind: e.target.value })} className={`${inputClass} font-normal`}>
            {Object.entries(KINDS).map(([kind, words]) => <option key={kind} value={kind}>{words}</option>)}
          </select>
        </label>
        <Box label="Help text (optional)" value={f.help} maxLength={300} onChange={(e) => set({ help: e.target.value })} />
      </div>
      {hasOptions(f.kind) && <Box long={4} label="Choices" help="Write each choice on its own line." value={f.options.join("\n")} onChange={(e) => set({ options: e.target.value.split("\n") })} />}
      <div className="flex flex-wrap items-center gap-2">
        <label className="mr-auto flex min-h-11 items-center gap-3">
          <input suppressHydrationWarning type="checkbox" checked={f.required} onChange={(e) => set({ required: e.target.checked })} className="h-5 w-5 accent-blue-800" />
          Must be answered
        </label>
        {mover("up", "↑", -1, i === 0)}
        {mover("down", "↓", 1, i === count - 1)}
        <button type="button" className={`${small} text-red-800`} aria-label={`Remove ${name}`} onClick={onRemove}>Remove</button>
      </div>
    </li>
  );
}

export function FormStudio({ work }) {
  const [live, setLive] = useState({ form: work.form, base: work.base, active: work.active });
  const [form, setForm] = useState(work.form);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const dirty = !same(form, live.form);
  useUnsaved(dirty);

  const change = (part) => { setForm((now) => ({ ...now, ...part })); setState(null); };
  const setting = (part) => change({ settings: { ...form.settings, ...part } });
  const fields = (next) => change({ fields: next });
  function move(from, by) {
    const next = [...form.fields];
    next.splice(from + by, 0, ...next.splice(from, 1));
    fields(next);
  }

  async function publish() {
    setBusy(true);
    const sent = tidy(form);
    const result = await attempt(publishForm({ id: work.id, base: live.base, form: sent }));
    if (result.ok) { setForm(sent); setLive({ form: sent, base: result.base, active: true }); }
    setState(result);
    setBusy(false);
  }

  return (
    <div className="min-h-full">
      <StudioBar title={`Form: ${form.name || "no name"}`} dirty={dirty || !live.active} busy={busy} onPublish={publish} state={state}>
        <button type="button" className={quietButton} disabled={!dirty} onClick={() => { setForm(live.form); setState(null); }}>Undo changes</button>
      </StudioBar>
      <div className="mx-auto grid max-w-7xl gap-10 p-4 pb-16 md:p-8 lg:grid-cols-2">
        <div className="space-y-8">
          <Box label="Form name" help="Only staff see this." value={form.name} maxLength={80} onChange={(e) => change({ name: e.target.value })} />
          <section>
            <h2 className="text-xl font-bold">Questions</h2>
            <p className="mt-1">Ask only for what CEVA really needs.</p>
            <ul className="mt-3 divide-y divide-slate-300 border-y border-slate-300">
              {form.fields.map((f, i) => (
                <QuestionEditor key={f.id} f={f} i={i} count={form.fields.length} onMove={(by) => move(i, by)}
                  onChange={(next) => fields(form.fields.map((old, n) => (n === i ? next : old)))} onRemove={() => fields(form.fields.filter((_, n) => n !== i))} />
              ))}
            </ul>
            <button type="button" className={`${quietButton} mt-4`} onClick={() => fields([...form.fields, newQuestion()])}>Add a question</button>
          </section>
          <section className="space-y-4">
            <h2 className="text-xl font-bold">Words around the form</h2>
            <Box long={3} label="Why CEVA asks" help="Visitors see this above the button. Say what the details are used for." value={form.settings.why} maxLength={600} onChange={(e) => setting({ why: e.target.value })} />
            <Box label="Button" value={form.settings.button} maxLength={40} onChange={(e) => setting({ button: e.target.value })} />
            <Box long={2} label="Thank-you message" value={form.settings.thanks} maxLength={400} onChange={(e) => setting({ thanks: e.target.value })} />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-bold">Published before</h2>
            <HistoryList history={work.history} onOpen={(data) => { setForm(data); setState(null); }} />
          </section>
        </div>
        <section aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-2 text-sm font-semibold">Preview</h2>
          <div className="site overflow-y-auto border border-slate-300 p-5 lg:max-h-[calc(100vh-10rem)]"><FormView form={tidy(form)} preview /></div>
        </section>
      </div>
    </div>
  );
}
