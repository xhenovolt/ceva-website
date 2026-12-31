import { COLLECTIONS, showWhen } from "@/lib/collections";
import { Button, Picture, Section } from "./parts";

const LOOK = { background: "plain", spacing: "normal", width: "narrow", align: "left", show: "all", hidden: false };

const FACTS = {
  news: (d) => [["Published", showWhen(d.date)]],
  event: (d) => [["When", d.ends ? `${showWhen(d.starts)} to ${sameDay(d) ? d.ends.slice(11) : showWhen(d.ends)}` : showWhen(d.starts)], ["Where", d.place]],
  role: (d) => [["Kind", d.kind === "paid" ? "Paid" : "Volunteer"], ["Where", d.place], ["Apply by", showWhen(d.closes)]],
};
const sameDay = (d) => d.starts.slice(0, 10) === d.ends.slice(0, 10);

/**
 * One entry on its own page. `data` must come from `parseEntry`, which cleans the text.
 * `list` is the address of the page that lists all entries, if there is one.
 */
export function EntryView({ type, title, data, picture, list, themeCss }) {
  const facts = (FACTS[type]?.(data) ?? []).filter(([, value]) => value);
  return (
    <main className="site">
      {themeCss && <style dangerouslySetInnerHTML={{ __html: themeCss }} />}
      <Section look={{ ...LOOK, background: "glow" }}>
        <h1>{title}</h1>
        {facts.length > 0 && <dl className="b-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        {data.summary && <p className="b-lead">{data.summary}</p>}
      </Section>
      <Section look={LOOK}>
        {picture && <div className="b-entry-picture"><Picture media={picture} priority sizes="(min-width: 48rem) 44rem, 100vw" /></div>}
        <div className="b-prose" dangerouslySetInnerHTML={{ __html: data.body ?? "" }} />
        <div className="b-actions">
          <Button href={data.link} label={data.linkLabel} />
          {list && <Button href={list} label={`All ${COLLECTIONS[type].label.toLowerCase()}`} tone="link" />}
        </div>
      </Section>
    </main>
  );
}
