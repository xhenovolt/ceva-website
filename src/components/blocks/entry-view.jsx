import { COLLECTIONS, PEOPLE, readTopics, showWhen, STAGES } from "@/lib/collections";
import { Gallery } from "./lists";
import { Button, Picture, Section } from "./parts";
import { hasVisual, Visual } from "./visual";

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
  const found = (item) => ({ ...item, picture: media.get(item.picture?.id), video: media.get(item.video?.id) });
  const main = found(data);
  const { picture } = main;
  const pictures = (data.pictures ?? []).map(found);
  const gallery = (data.gallery ?? []).map(found).filter(hasVisual);
  const placed = (data.placed ?? []).map(found);
  const wide = pictures.length > 0 || placed.length > 0;
  const more = gallery.length > 0 && <div className="b-entry-more"><Gallery.render choose layout={data.galleryAs} items={gallery} seconds="0" /></div>;
  const person = type === "team";
  const edge = data.mainAs === "edge" && !person && hasVisual(main);
  const film = main.video || data.videoUrl;
  const shown = !person && hasVisual(main) && (film || edge ? <Visual of={main} title={title} ratio={edge ? "16x9" : undefined} priority sizes="100vw" /> : <Picture media={picture} priority sizes="(min-width: 48rem) 44rem, 100vw" />);
  const facts = [...(FACTS[type]?.(data) ?? []), ["Topics", readTopics(data.topics).join(", ")]].filter(([, value]) => value);
  return (
    <main className="site">
      {themeCss && <style dangerouslySetInnerHTML={{ __html: themeCss }} />}
      <Section look={{ ...LOOK, background: "glow" }}>
        <h1>{title}</h1>
        {facts.length > 0 && <dl className="b-facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
        {data.summary && !person && <p className="b-lead">{data.summary}</p>}
      </Section>
      {edge && <Section look={{ ...LOOK, width: "edge" }}><div className="b-picture">{shown}</div></Section>}
      <Section look={{ ...LOOK, placed, width: wide ? "normal" : "narrow" }}>
        {pictures.length > 0 && <Gallery.render choose layout="grid" items={pictures} />}
        {person && (picture || data.summary) && (
          <div className="b-person">
            {picture && <Picture media={picture} priority ratio="1x1" sizes="16rem" />}
            {data.summary && <p>{data.summary}</p>}
          </div>
        )}
        {!edge && shown && <div className="b-entry-picture">{shown}</div>}
        {data.galleryAt === "before" && more}
        {data.body && <div className="b-prose" dangerouslySetInnerHTML={{ __html: data.body }} />}
        {data.galleryAt !== "before" && more}
        <div className="b-actions b-more">
          <Button href={data.link} label={data.linkLabel} />
          {list && <Button href={list} label={`All ${COLLECTIONS[type].label.toLowerCase()}`} tone="link" />}
        </div>
      </Section>
    </main>
  );
}
