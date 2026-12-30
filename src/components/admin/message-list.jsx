import { MessageActions } from "./message-actions";

const time = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" });

function buttonsFor(message) {
  if (message.deletedAt) return [["untrash", "Restore"]];
  if (message.spam) return [["notSpam", "Not spam"], ["trash", "Move to trash"]];
  return [message.read ? ["unread", "Mark as new"] : ["read", "Mark as read"], ["spam", "Spam"], ["trash", "Move to trash"]];
}

function Answer({ kind, value }) {
  const link = "text-blue-800 underline";
  if (kind === "email") return <a href={`mailto:${encodeURIComponent(value)}`} className={link}>{value}</a>;
  if (kind === "phone") return <a href={`tel:${value.replace(/[^+\d]/g, "")}`} className={link}>{value}</a>;
  return Array.isArray(value) ? value.join(", ") : value;
}

export function MessageList({ messages, mayErase }) {
  return (
    <ul className="space-y-4">
      {messages.map((message) => (
        <li key={message.id} className={`rounded border border-slate-300 bg-white p-4 ${!message.read && !message.spam && !message.deletedAt ? "border-l-4 border-l-blue-800" : ""}`}>
          <h2 className="flex flex-wrap justify-between gap-x-4 font-bold">{message.form.name}<time dateTime={message.createdAt.toISOString()} className="text-sm font-normal">{time.format(message.createdAt)}</time></h2>
          <dl className="mt-3 space-y-2">
            {message.data.answers.map((answer) => (
              <div key={answer.id}>
                <dt className="text-sm text-slate-600">{answer.label}</dt>
                <dd className="whitespace-pre-line wrap-anywhere"><Answer {...answer} /></dd>
              </div>
            ))}
          </dl>
          <MessageActions id={message.id} buttons={buttonsFor(message)} mayErase={mayErase && Boolean(message.deletedAt)} />
        </li>
      ))}
    </ul>
  );
}
