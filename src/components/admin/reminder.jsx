"use client";

import { useState } from "react";
import { clearReminder } from "@/app/admin/(panel)/pages/actions";

/** A note to staff about something still missing. It is never on the website, and goes away for good with Done. */
export function Reminder({ kind, id, text, mayClear }) {
  const [state, setState] = useState({});
  if (state.ok) return <p role="status" className="text-sm text-good">{state.message}</p>;
  async function clear() {
    setState({ busy: true });
    setState(await clearReminder({ kind, id }).catch(() => ({ message: "Not saved. Check your connection and try again." })));
  }
  return (
    <div className="text-sm">
      <p className="text-warn"><strong>Reminder for staff:</strong> {text}</p>
      {mayClear && <button type="button" disabled={state.busy} onClick={clear} className="min-h-11 cursor-pointer font-semibold text-brand underline">{state.busy ? "Saving…" : "Done, remove this reminder"}</button>}
      <p role="alert" className="text-bad empty:hidden">{state.message}</p>
    </div>
  );
}
