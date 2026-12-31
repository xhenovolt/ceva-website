import Link from "next/link";
import { PageHead } from "./ui";

const format = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
const DATES = { day: format({ weekday: "short", day: "numeric", month: "short" }), week: format({ day: "numeric", month: "short" }), month: format({ month: "long", year: "numeric" }) };
const SHORT = { ...DATES, day: DATES.week, month: format({ month: "short", year: "2-digit" }) };
const number = (n) => n.toLocaleString("en");
const visitors = (n) => (n === 1 ? "1 visitor" : `${number(n)} visitors`);

/** One number, and how it compares with the same number of days before. */
export function Tile({ label, value, before, days, note }) {
  const change = before ? Math.round(((value - before) / before) * 100) : null;
  return (
    <div className="adm-card flex flex-col">
      <dt className="text-dim">{label}</dt>
      <dd className="text-3xl font-bold">{number(value)}</dd>
      {change !== null && <dd className="text-sm text-dim">{change === 0 ? "The same as" : `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}% ${change > 0 ? "more" : "fewer"} than`} in the {days} days before</dd>}
      {note && <dd className="text-sm text-dim">{note}</dd>}
    </div>
  );
}

/** Visitors over time. The table holds the same numbers for anyone who cannot use the chart. */
export function VisitorsChart({ steps, step }) {
  const most = Math.max(...steps.map((s) => s.visitors));
  const date = (s, how = DATES) => how[step].format(new Date(`${s.at}T00:00:00Z`));
  const name = (s) => (step === "week" ? `Week of ${date(s)}` : date(s));
  return (
    <section className="adm-card">
      <h2 className="text-lg font-bold">Visitors each {step}</h2>
      {most === 0 ? <p className="text-dim">Nobody has been counted in this period yet. Counting started when this page was added.</p> : (
        <>
          <div aria-hidden="true" className="mt-10">
            <div className="adm-bars">
              {steps.map((s) => <div key={s.at} className="adm-bar">{s.visitors > 0 && <span style={{ height: `${(s.visitors / most) * 100}%` }} />}<b>{name(s)}: {visitors(s.visitors)}</b></div>)}
            </div>
            <p className="mt-2 flex justify-between text-sm text-dim"><span>{date(steps[0], SHORT)}</span><span>Busiest {step}: {visitors(most)}</span><span>{step === "day" ? "Today" : `This ${step}`}</span></p>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer py-2 font-semibold text-brand">Show as a table</summary>
            <table className="w-full text-left"><thead><tr><th className="py-1">When</th><th className="text-right">Visitors</th><th className="text-right">Pages opened</th></tr></thead>
              <tbody>{steps.map((s) => <tr key={s.at} className="border-t border-line"><td className="py-1">{name(s)}</td><td className="text-right tabular-nums">{number(s.visitors)}</td><td className="text-right tabular-nums">{number(s.views)}</td></tr>)}</tbody></table>
          </details>
        </>
      )}
    </section>
  );
}

/** The ten most common pages, sources and so on, with a thin bar behind each number. */
export function TopList({ title, first, rows, empty = "Nothing yet." }) {
  const most = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <section className="adm-card min-w-0">
      <h2 className="text-lg font-bold">{title}</h2>
      {!rows.length ? <p className="text-dim">{empty}</p> : (
        <table className="mt-2 w-full table-fixed text-left">
          <thead className="text-sm text-dim"><tr><th className="py-2 font-semibold">{first}</th><th className="w-20 text-right font-semibold">Visitors</th><th className="w-20 text-right font-semibold">Opened</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-t border-line">
                <td className="py-2 pr-3 wrap-anywhere">{r.href ? <a href={r.href} target="_blank" rel="noreferrer" className="hover:underline">{r.name}</a> : r.name}
                  <span aria-hidden="true" className="mt-1 block h-1 rounded-full bg-brand" style={{ width: `${Math.max(2, (r.visitors / most) * 100)}%` }} /></td>
                <td className="text-right align-top tabular-nums py-2">{number(r.visitors)}</td><td className="text-right align-top tabular-nums py-2">{number(r.views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const RANGES = { 7: "7 days", 30: "30 days", 90: "3 months", 365: "12 months" };
const names = new Intl.DisplayNames("en", { type: "region" });
const pageName = (path) => (path === "/" ? "Home" : path);

/** The whole visitors page. */
export function VisitorsReport({ days, report }) {
  const { totals, earlier, step, steps, pages, sources, devices, countries, robots } = report;
  const robotViews = robots.reduce((sum, r) => sum + r.views, 0);
  return (
    <div className="space-y-6">
      <PageHead title="Visitors">People who opened the website. Robots and signed-in staff are not in these numbers.</PageHead>
      <nav aria-label="Period" className="adm-tabs">
        {Object.entries(RANGES).map(([key, words]) => <Link key={key} href={`/admin/visitors?days=${key}`} aria-current={Number(key) === days ? "page" : undefined} className="adm-tab">{words}</Link>)}
      </nav>
      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Visitors" value={totals.visitors} before={earlier.visitors} days={days} />
        <Tile label="Pages opened" value={totals.views} before={earlier.views} days={days} />
        <Tile label="Visitors today" value={totals.today} />
        <Tile label="Came back" value={totals.returning} note="Only people who accepted the cookie" />
      </dl>
      <VisitorsChart steps={steps} step={step} />
      <div className="adm-grid visitors-lists">
        <TopList title="Pages people open" first="Page" rows={pages.map((r) => ({ ...r, name: pageName(r.name), href: r.name }))} />
        <TopList title="Where people come from" first="Website or app" rows={sources} empty="Nobody has come from another website or app yet, or their browser did not say." />
        <TopList title="Countries" first="Country" rows={countries.map((r) => ({ ...r, name: names.of(r.name) ?? r.name }))} empty="No countries are known yet." />
        <TopList title="Devices" first="Device" rows={devices} />
      </div>
      <section className="adm-card">
        <h2 className="text-lg font-bold">Robots</h2>
        <p className="mb-3 text-dim">{robotViews ? `Robots opened pages ${robotViews.toLocaleString("en")} ${robotViews === 1 ? "time" : "times"}. Search engines need to, so that people can find CEVA.` : "No robots have come by yet."}</p>
        {robots.length > 0 && <table className="w-full max-w-xl text-left"><thead className="text-sm text-dim"><tr><th className="py-2 font-semibold">Robot</th><th className="text-right font-semibold">Pages opened</th></tr></thead><tbody>{robots.map((r) => <tr key={r.name} className="border-t border-line"><td className="py-2">{r.name}</td><td className="text-right tabular-nums">{r.views.toLocaleString("en")}</td></tr>)}</tbody></table>}
      </section>
      <details className="adm-card">
        <summary className="cursor-pointer font-bold">How visitors are counted</summary>
        <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5">
          <li>Someone who opens several pages on one day is one visitor. Someone who comes on two days counts twice, unless they accepted the cookie.</li>
          <li>People who share one internet connection and use the same kind of phone can look like one visitor.</li>
          <li>Robots are recognised by what they say about themselves. A few pretend to be people, so treat the numbers as close estimates.</li>
          <li>No names or internet addresses are kept. Numbers older than about 13 months are deleted.</li>
        </ul>
      </details>
    </div>
  );
}
