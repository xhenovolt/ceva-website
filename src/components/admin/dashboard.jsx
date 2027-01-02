const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Kampala" });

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
