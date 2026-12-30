"use client";

import { useActionState, useState } from "react";
import { changeMessage } from "@/app/admin/(panel)/inbox/actions";
import { Notice } from "./fields";
import { quietButton } from "./studio";

export function MessageActions({ id, buttons, mayErase }) {
  const [state, action, pending] = useActionState(changeMessage, null);
  const [sure, setSure] = useState(false);
  const button = (change, words, more = "") => <button key={change} suppressHydrationWarning name="change" value={change} disabled={pending} className={`${quietButton} text-sm ${more}`}>{words}</button>;
  return (
    <form action={action} className="mt-4 space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-2">
        {buttons.map(([change, words]) => button(change, words))}
        {mayErase && !sure && <button type="button" className={`${quietButton} text-sm text-red-800`} onClick={() => setSure(true)}>Delete for good</button>}
        {mayErase && sure && (
          <>
            <span>This cannot be undone.</span>
            {button("erase", "Yes, delete for good", "text-red-800")}
            <button type="button" className={`${quietButton} text-sm`} onClick={() => setSure(false)}>Keep it</button>
          </>
        )}
      </div>
      <Notice state={state} />
    </form>
  );
}
