const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

export function ActivityList({ logs }) {
  if (!logs.length) return <p>Nothing has been changed yet.</p>;
  return (
    <ul className="divide-y divide-slate-300 border-y border-slate-300">
      {logs.map((log) => (
        <li key={log.id} className="py-3">
          <p>{log.summary}</p>
          <p className="text-sm text-slate-600">
            {log.staff?.name ?? "Setup"}, <time dateTime={log.createdAt.toISOString()}>{when.format(log.createdAt)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
