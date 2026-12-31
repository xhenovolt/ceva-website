"use client";

import { useActionState } from "react";
import { changeEntries } from "@/app/admin/(panel)/entries/actions";
import { Notice } from "./fields";
import { quietButton } from "./styles";

/** The list form: tick entries, then choose what to do with them. `rows` are drawn by the server. */
export function EntryListForm({ buttons, children }) {
  const [state, action, pending] = useActionState(changeEntries, null);
  return (
    <form action={action} className="space-y-3">
      <fieldset disabled={pending} className="min-w-0 space-y-3">
        {children}
        {buttons.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1">With the ticked ones:</span>
            {buttons.map(([key, words]) => <button key={key} suppressHydrationWarning name="do" value={key} className={`${quietButton} text-sm`}>{words}</button>)}
          </div>
        )}
      </fieldset>
      <Notice state={state} />
    </form>
  );
}
