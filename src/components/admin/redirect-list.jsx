import Link from "next/link";
import { deleteRedirectAction, saveRedirectAction } from "@/app/admin/(panel)/redirects/actions";
import { ActionForm, Field } from "./fields";
import { inputClass, quietButton } from "./styles";
import { Badge, Empty } from "./ui";

const KINDS = [["yes", "For good", "Google and browsers remember the new address. Use this when a page has really moved."], ["no", "For now", "Use this when the old address will have its own page again."]];

export function RedirectForm({ editing }) {
  return (
    <section className="adm-card max-w-3xl">
      <h2 className="mb-3 text-xl font-bold">{editing ? "Change this redirect" : "Send an old address to a new one"}</h2>
      <ActionForm action={saveRedirectAction} submit={editing ? "Save the change" : "Save"}>
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <Field name="from" label="Old address" help="For example /old-page.html. You can paste the whole address." defaultValue={editing?.from} required maxLength={500} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        <Field name="to" label="New address" help="A live page here, such as /about, or another website starting with https://" defaultValue={editing?.to} required maxLength={500} autoCapitalize="none" autoComplete="off" spellCheck={false} />
        <fieldset>
          <legend className="font-semibold">How long</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {KINDS.map(([key, title, about]) => (
              <label key={key} className="flex cursor-pointer gap-3 rounded-xl border border-edge bg-panel p-3 has-checked:border-brand has-checked:bg-brand-soft">
                <input suppressHydrationWarning type="radio" name="lasting" value={key} defaultChecked={(editing?.permanent ?? true) === (key === "yes")} className="mt-1 h-4 w-4 accent-brand" />
                <span><span className="block font-semibold">{title}</span><span className="text-sm">{about}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      </ActionForm>
      {editing && <p className="mt-4"><Link href="/admin/redirects" className="font-semibold text-brand underline">Add another instead</Link></p>}
    </section>
  );
}

export function RedirectList({ redirects, search }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Redirects</h2>
      {(search || redirects.length > 5) && (
        <form className="flex max-w-xl items-end gap-2">
          <label className="grow font-semibold">Find an address<input suppressHydrationWarning type="search" name="q" defaultValue={search} className={`${inputClass} font-normal`} /></label>
          <button className={quietButton}>Find</button>
        </form>
      )}
      {!redirects.length ? <Empty>{search ? "Nothing matches." : "No redirects yet."}</Empty> : (
        <ul className="adm-list">
          {redirects.map((row) => (
            <li key={row.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-3">
              <div className="min-w-0 max-w-2xl">
                <p className="wrap-anywhere"><span className="font-semibold">{row.from}</span> <span aria-hidden="true">→</span><span className="sr-only">leads to</span> {row.to}</p>
                <p className="mt-1 flex flex-wrap gap-1 text-sm">
                  <Badge>{row.permanent ? "For good" : "For now"}</Badge>
                  {row.automatic && <Badge>Made when a page moved</Badge>}
                  {row.lost && <Badge tone="bad">Nothing is live at the new address</Badge>}
                  {row.hidden && <Badge tone="warn">Not used: a live page has the old address</Badge>}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-1">
                <Link href={`/admin/redirects?edit=${row.id}`} className="adm-btn adm-btn-soft">Change<span className="sr-only"> {row.from}</span></Link>
                <ActionForm quiet action={deleteRedirectAction} submit={<>Remove<span className="sr-only"> {row.from}</span></>} className="[&>div:not(:empty)]:mb-2"><input type="hidden" name="id" value={row.id} /></ActionForm>
              </div>
            </li>
          ))}
        </ul>
      )}
      {redirects.length === 200 && <p className="text-sm text-dim">The newest 200 are shown. Use the search to find others.</p>}
    </section>
  );
}

export function OldAddresses({ items }) {
  if (!items.length) return null;
  return (
    <details className="adm-card max-w-3xl">
      <summary className="cursor-pointer font-semibold">From the old website ({items.length})</summary>
      <p className="my-3 text-sm text-dim">These work by themselves. To send one somewhere else, save it in the form at the top.</p>
      <ul className="space-y-1">{items.map(({ from, to }) => <li key={from} className="wrap-anywhere"><span className="font-semibold">{from}</span> <span aria-hidden="true">→</span><span className="sr-only">leads to</span> {to}</li>)}</ul>
    </details>
  );
}
