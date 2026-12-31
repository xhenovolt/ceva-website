import Link from "next/link";
import { Icon } from "./icons";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Kampala" });

/** A number with a ring showing how much of the whole it is. */
export function Stat({ href, icon, label, value, total, note }) {
  const part = total ? value / total : 0;
  const around = 2 * Math.PI * 26;
  return (
    <Link href={href} className="adm-card flex items-center gap-4 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none">
      <span className="relative grid size-16 shrink-0 place-items-center text-brand">
        <svg aria-hidden="true" viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="5">
          <circle cx="30" cy="30" r="26" className="stroke-soft" />
          {part > 0 && <circle cx="30" cy="30" r="26" stroke="currentColor" strokeLinecap="round" strokeDasharray={`${around * part} ${around}`} />}
        </svg>
        <Icon name={icon} />
      </span>
      <span className="min-w-0"><span className="block text-dim">{label}</span><span className="block text-2xl font-bold">{value}{total !== undefined && <span className="text-base font-normal text-dim"> of {total}</span>}</span>{note && <span className="block text-sm text-dim">{note}</span>}</span>
    </Link>
  );
}

/** Messages in each of the last weeks. The table holds the same numbers for anyone who cannot use the chart. */
export function MessagesChart({ weeks }) {
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  const most = Math.max(...weeks.map((week) => week.count));
  const words = (count) => (count === 1 ? "1 message" : `${count} messages`);
  return (
    <section className="adm-card">
      <h2 className="text-lg font-bold">Messages from visitors</h2>
      <p className={total ? "mb-10 text-dim" : "text-dim"}>{total ? `${words(total)} in the last ${weeks.length} weeks` : `None in the last ${weeks.length} weeks`}</p>
      {total > 0 && (
        <>
          <div aria-hidden="true">
            <div className="adm-bars">
              {weeks.map((week) => (
                <div key={week.start.getTime()} className="adm-bar">
                  {week.count > 0 && <span style={{ height: `${(week.count / most) * 100}%` }} />}
                  <b>Week of {day.format(week.start)}: {words(week.count)}</b>
                </div>
              ))}
            </div>
            <p className="mt-2 flex justify-between text-sm text-dim"><span>{day.format(weeks[0].start)}</span><span>Busiest week: {most}</span><span>This week</span></p>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer py-2 font-semibold text-brand">Show as a table</summary>
            <table className="w-full text-left"><thead><tr><th className="py-1">Week of</th><th>Messages</th></tr></thead><tbody>{weeks.map((week) => <tr key={week.start.getTime()} className="border-t border-line"><td className="py-1">{day.format(week.start)}</td><td>{week.count}</td></tr>)}</tbody></table>
          </details>
        </>
      )}
    </section>
  );
}
