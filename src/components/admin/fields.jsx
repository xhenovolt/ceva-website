"use client";

import { useActionState } from "react";
import { buttonClass, inputClass, quietButton } from "./styles";

// Password managers and form fillers add attributes to form controls before React
// starts, which React reports as a mismatch. `suppressHydrationWarning` on those
// controls ignores that; it applies to the control itself and nothing around it.
export function Field({ label, help, id, children, ...props }) {
  const fieldId = id ?? props.name;
  return (
    <div>
      <label htmlFor={fieldId} className="font-semibold">{label}</label>
      {help && <p id={`${fieldId}-help`} className="text-sm text-dim">{help}</p>}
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
        <p className={`rounded-lg border-l-4 px-3 py-2 ${state.ok ? "border-good bg-good-soft text-good" : "border-bad bg-bad-soft text-bad"}`}>
          {state.message}
        </p>
      )}
    </div>
  );
}

/** A form bound to a server action that returns { ok, message }. `quiet` gives it the plain button. */
export function ActionForm({ action, submit, children, quiet, className = "space-y-5" }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      <Notice state={state} />
      <button suppressHydrationWarning className={quiet ? quietButton : buttonClass} disabled={pending}>{pending ? "Saving…" : submit}</button>
    </form>
  );
}
