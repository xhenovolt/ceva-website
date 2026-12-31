const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

export function ActivityList({ logs }) {
  if (!logs.length) return <p className="text-dim">Nothing has been changed yet.</p>;
  return (
    <ul className="adm-timeline">
      {logs.map((log) => (
        <li key={log.id}>
          <p className="wrap-anywhere">{log.summary}</p>
          <p className="text-sm text-dim">
            {log.staff?.name ?? "Setup"}, <time dateTime={log.createdAt.toISOString()}>{when.format(log.createdAt)}</time>
          </p>
        </li>
      ))}
    </ul>
  );
}
