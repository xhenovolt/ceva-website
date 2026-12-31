import Link from "next/link";

/** The top of an admin screen. `actions` sit on the right. */
export function PageHead({ title, back, actions, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 max-w-3xl">
        {back && <Link href={back[0]} className="text-sm font-semibold text-brand hover:underline">← {back[1]}</Link>}
        <h1 className="text-2xl font-bold wrap-anywhere md:text-3xl">{title}</h1>
        {children && <div className="mt-1 text-dim">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** A short state. `tone` is good, warn, bad or brand. The words always say it too. */
export const Badge = ({ tone, children }) => <span className={`adm-badge ${tone ? `adm-badge-${tone}` : ""}`}>{children}</span>;

/** Live, scheduled or draft, for pages, entries and shared sections. */
export function StateBadge({ live, changed, scheduled, draft = "Draft" }) {
  if (live) return <span className="inline-flex flex-wrap gap-1"><Badge tone="good">Live</Badge>{changed && <Badge tone="warn">Changes not published yet</Badge>}</span>;
  return scheduled ? <Badge tone="brand">{scheduled}</Badge> : <Badge>{draft}</Badge>;
}

/** What a list shows when it has nothing. */
export const Empty = ({ children }) => <p className="adm-card py-10 text-center text-dim">{children}</p>;
