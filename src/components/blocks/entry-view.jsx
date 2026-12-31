import { COLLECTIONS, PEOPLE, readTopics, showWhen, STAGES } from "@/lib/collections";
import { Gallery } from "./lists";
import { Button, Picture, Section } from "./parts";

const LOOK = { background: "plain", spacing: "normal", width: "narrow", align: "left", show: "all", hidden: false };

const FACTS = {
  news: (d) => [["Published", showWhen(d.date)]],
  event: (d) => [["When", d.ends ? `${showWhen(d.starts)} to ${sameDay(d) ? d.ends.slice(11) : showWhen(d.ends)}` : showWhen(d.starts)], ["Where", d.place]],
  project: (d) => [["Stage", STAGES[d.stage]], ["Where", d.place], [d.ends ? "Dates" : "Start", d.ends ? `${showWhen(d.starts)} to ${showWhen(d.ends)}` : showWhen(d.starts)]],
  album: (d) => [["Date", showWhen(d.date)]],
  team: (d) => [["Role", d.role], ["Part of", PEOPLE[d.group]]],
  role: (d) => [["Kind", d.kind === "paid" ? "Paid" : "Volunteer"], ["Where", d.place], ["Apply by", showWhen(d.closes)]],
};
const sameDay = (d) => d.starts.slice(0, 10) === d.ends.slice(0, 10);

/**
 * One entry on its own page. `data` must come from `parseEntry`, which cleans the text.
 * `media` holds the files this reader may see, by id. `list` is the address of the page that lists all entries, if there is one.
 */
export function EntryView({ type, title, data, media, list, themeCss }) {
  const picture = media.get(data.picture?.id);
  const pictures = (data.pictures ?? []).map((item) => ({ ...item, picture: media.get(item.picture?.id) }));
  const person = type === "team";
  const facts = [...(FACTS[type]?.(data) ?? []), ["Topics", readTopics(data.topics).join(", ")]].filter(([, value]) => value);
  return (
    <main className="site">
      {themeCss && <style dangerouslySetInnerHTML={{ __html: themeCss }} />}
      <Section look={{ ...LOOK, background: "glow" }}>
        <h1>{title}</h1>
        {facts.length > 0 && <dl className="b-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        {data.summary && !person && <p className="b-lead">{data.summary}</p>}
      </Section>
      <Section look={pictures.length ? { ...LOOK, width: "normal" } : LOOK}>
        {pictures.length > 0 && <Gallery.render layout="grid" items={pictures} />}
        {person && (picture || data.summary) && (
          <div className="b-person">
            {picture && <Picture media={picture} priority ratio="1x1" sizes="16rem" />}
            {data.summary && <p>{data.summary}</p>}
          </div>
        )}
        {picture && !person && <div className="b-entry-picture"><Picture media={picture} priority sizes="(min-width: 48rem) 44rem, 100vw" /></div>}
        {data.body && <div className="b-prose" dangerouslySetInnerHTML={{ __html: data.body }} />}
        <div className="b-actions b-more">
          <Button href={data.link} label={data.linkLabel} />
          {list && <Button href={list} label={`All ${COLLECTIONS[type].label.toLowerCase()}`} tone="link" />}
        </div>
      </Section>
    </main>
  );
}
