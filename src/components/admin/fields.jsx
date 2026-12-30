"use client";

import { useActionState } from "react";

export const inputClass =
  "mt-1 block w-full rounded border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-blue-700";
export const buttonClass =
  "min-h-11 rounded bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60";

// Password managers and form fillers add attributes to form controls before React
// starts, which React reports as a mismatch. `suppressHydrationWarning` on those
// controls ignores that; it applies to the control itself and nothing around it.
export function Field({ label, help, id, children, ...props }) {
  const fieldId = id ?? props.name;
  return (
    <div>
      <label htmlFor={fieldId} className="font-semibold">{label}</label>
      {help && <p id={`${fieldId}-help`} className="text-sm text-slate-600">{help}</p>}
      {children ?? (
        <input suppressHydrationWarning id={fieldId} aria-describedby={help ? `${fieldId}-help` : undefined} className={inputClass} {...props} />
      )}
    </div>
  );
}

export function Notice({ state }) {
  return (
    <div role="status" aria-live="polite">
      {state?.message && (
        <p className={`rounded border-l-4 px-3 py-2 ${state.ok ? "border-green-700 bg-green-50 text-green-900" : "border-red-700 bg-red-50 text-red-900"}`}>
          {state.message}
        </p>
      )}
    </div>
  );
}

/** A form bound to a server action that returns { ok, message }. */
export function ActionForm({ action, submit, children, className = "space-y-5" }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <Notice state={state} />
      <button suppressHydrationWarning className={buttonClass} disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
