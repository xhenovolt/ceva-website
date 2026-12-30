import { safeHref } from "@/lib/blocks/fields";

export function Announcement({ text, linkLabel, link, tone }) {
  const href = safeHref(link);
  return (
    <aside aria-label="Announcement" className={`s-note s-note-${tone}`}>
      <p>{text}{href && linkLabel && <> <a href={href}>{linkLabel}</a></>}</p>
    </aside>
  );
}
