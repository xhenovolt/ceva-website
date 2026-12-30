"use client";

import { useEffect, useId, useRef, useState } from "react";
import { hasOptions, maxLength, TRAP } from "@/lib/forms/kinds";

const TYPES = { email: "email", phone: "tel", date: "date" };
const FILL = { email: "email", phone: "tel" };

function Question({ f, base, bad }) {
  const id = `${base}-${f.id}`;
  const describedBy = [f.help && `${id}-help`, bad && `${base}-problem`].filter(Boolean).join(" ") || undefined;
  const mark = f.required ? null : <span className="b-optional"> (optional)</span>;
  const help = f.help && <span id={`${id}-help`} className="b-field-help">{f.help}</span>;
  const common = { suppressHydrationWarning: true, name: f.id, "aria-describedby": describedBy, "aria-invalid": bad || undefined };
  if (hasOptions(f.kind)) {
    const several = f.kind === "several";
    return (
      <fieldset className="b-field" aria-describedby={describedBy}>
        <legend>{f.label}{mark}</legend>
        {help}
        {f.options.map((option) => (
          <label key={option} className="b-option"><input {...common} aria-describedby={undefined} type={several ? "checkbox" : "radio"} value={option} required={!several && f.required} />{option}</label>
        ))}
      </fieldset>
    );
  }
  if (f.kind === "tick") {
    return <div className="b-field"><label className="b-option"><input {...common} type="checkbox" value="Yes" required={f.required} /><span>{f.label}{mark}</span></label>{help}</div>;
  }
  const box = { ...common, id, required: f.required, maxLength: f.kind === "date" ? undefined : maxLength(f.kind) };
  return (
    <div className="b-field">
      <label htmlFor={id}>{f.label}{mark}</label>
      {help}
      {f.kind === "longText" ? <textarea {...box} rows={6} /> : <input {...box} type={TYPES[f.kind] ?? "text"} autoComplete={FILL[f.kind] ?? (/^your (full )?name$/i.test(f.label) ? "name" : undefined)} />}
    </div>
  );
}

export function FormView({ form, preview = false }) {
  const base = useId();
  const opened = useRef(0);
  const message = useRef(null);
  const element = useRef(null);
  const [state, setState] = useState({ step: "open" });
  useEffect(() => { opened.current = Date.now(); }, []);
  useEffect(() => {
    if (state.step === "sent") message.current?.focus();
    if (state.field) element.current?.querySelector(`[name="${state.field}"]`)?.focus();
  }, [state]);

  async function send(event) {
    event.preventDefault();
    if (preview || state.step === "sending") return;
    const data = new FormData(event.currentTarget);
    data.set("took", String(Date.now() - opened.current));
    setState({ step: "sending" });
    try {
      const response = await fetch(`/api/forms/${form.slug}`, { method: "POST", body: data, headers: { Accept: "application/json" } });
      const body = await response.json();
      setState(response.ok ? { step: "sent", message: body.message } : { step: "open", message: body.message, field: body.field });
    } catch {
      setState({ step: "open", message: "Not sent. Check your connection and try again. Your answers are still here." });
    }
  }

  if (state.step === "sent") return <p ref={message} tabIndex={-1} role="status" className="b-form-sent">{state.message}</p>;
  return (
    <form ref={element} onSubmit={send} action={preview ? undefined : `/api/forms/${form.slug}`} method="post" className="b-form">
      {form.fields.map((f) => <Question key={f.id} f={f} base={base} bad={state.field === f.id} />)}
      <div className="b-trap" aria-hidden="true"><label>Leave this empty<input suppressHydrationWarning name={TRAP} tabIndex={-1} autoComplete="off" /></label></div>
      <p className="b-form-why">{form.settings.why}</p>
      <div id={`${base}-problem`} role="alert">{state.message && <p className="b-form-problem">{state.message}</p>}</div>
      <p><button suppressHydrationWarning type={preview ? "button" : "submit"} disabled={state.step === "sending"} className="b-button b-button-main">{state.step === "sending" ? "Sending…" : form.settings.button}</button></p>
    </form>
  );
}
