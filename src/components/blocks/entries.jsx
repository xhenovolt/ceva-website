import { autoplay, cardStyle, choice, link, text } from "@/lib/blocks/fields";
import { COLLECTIONS } from "@/lib/collections";
import { mediaUrl } from "@/lib/media/rules";
import { Carousel } from "./carousel";
import { Numbers, Questions, Testimonials } from "./lists";
import { Button, Hint, Picture, Title } from "./parts";
import { Visual } from "./visual";

/** Kinds that look the same as a block of their own. The others are drawn as cards. */
const AS_BLOCK = {
  testimonial: ({ items, ...rest }) => <Testimonials.render {...rest} items={items.map((item) => ({ quote: item.quote, name: item.title, role: item.meta[0], picture: item.picture }))} />,
  number: ({ items, heading }) => <Numbers.render heading={heading} items={items.map((item) => ({ value: item.value, label: item.title }))} />,
  question: ({ items, heading }) => <Questions.render heading={heading} items={items.map((item) => ({ question: item.title, answer: item.answer }))} />,
  document: ({ items, heading }) => (
    <>
      {heading && <Title>{heading}</Title>}
      <ul className="b-documents">
        {items.filter((item) => item.document).map((item, i) => <li key={i}><a href={mediaUrl(item.document.id)}>{item.title} (PDF)</a><span>{item.meta[0]}</span></li>)}
      </ul>
    </>
  ),
};

function CardTop({ type, item }) {
  if (type === "video") return <Visual of={{ picture: item.picture, video: item.video, videoUrl: item.url }} title={item.title} ratio="16x9" sizes="(min-width: 48rem) 24rem, 100vw" />;
  return item.picture && <Picture media={item.picture} ratio={type === "partner" ? undefined : type === "team" ? "1x1" : "4x3"} sizes="(min-width: 48rem) 24rem, 100vw" />;
}

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

/** The day of an event as a tile. The full date is in the words below it. */
function DateTile({ day }) {
  const date = new Date(`${day.slice(0, 10)}T00:00:00Z`);
  return <span className="b-date" aria-hidden="true"><b>{date.getUTCDate()}</b>{MONTH.format(date)}</span>;
}

export const Entries = {
  label: "List of entries",
  category: "lists",
  fields: {
    heading: text("Heading"),
    type: choice("What to show", Object.fromEntries(Object.entries(COLLECTIONS).map(([key, c]) => [key, c.label])), { entryType: true }),
    topic: text("Only this topic", { max: 80 }),
    which: choice("If events: which ones", { coming: "Coming up", past: "Already past", all: "All" }),
    people: choice("If people: which ones", { all: "Everyone", team: "Team", board: "Board" }),
    order: choice("Order", { usual: "Usual order", reverse: "The other way round", title: "A to Z" }),
    limit: choice("How many at most", { 3: "3", 6: "6", 12: "12", 48: "48" }, { initial: "6" }),
    layout: choice("Layout, for entries shown as cards", { carousel: "Carousel", grid: "Side by side", rows: "One per row" }),
    style: cardStyle(),
    seconds: autoplay,
    empty: text("Words when there is nothing to show (leave empty to hide the section)", { max: 200, initial: "Nothing here just now. Please look again soon." }),
    moreLabel: text("Button", { max: 40 }),
    moreLink: link("Button link"),
  },
  // `items` is chosen from the live entries, see `pickEntries`.
  render: ({ heading, type, layout, style, seconds, items = [], empty, moreLabel, moreLink, puck }) => {
    const Special = items.length > 0 && AS_BLOCK[type];
    const more = moreLabel && moreLink && <p className="b-more"><Button href={moreLink} label={moreLabel} /></p>;
    if (Special) return <><Special heading={heading} seconds={seconds} items={items} puck={puck} />{more}</>;
    const Name = heading ? "h3" : "h2";
    const cards = items.map((item, i) => (
      <article key={i} className={`b-card b-card-${type}`}>
        <CardTop type={type} item={item} />
        {type === "event" && item.from && <DateTile day={item.from} />}
        <div>
          <Name>{item.href ? <a href={item.href}>{item.title}</a> : item.title}</Name>
          {item.meta.length > 0 && <p className="b-meta">{item.meta.join(" · ")}</p>}
          {item.summary && <p>{item.summary}</p>}
        </div>
      </article>
    ));
    return (
      <>
        {heading && <Title>{heading}</Title>}
        {!items.length && (empty ? <p>{empty}</p> : <Hint puck={puck}>Nothing to show yet</Hint>)}
        {items.length > 0 && (layout === "carousel"
          ? <Carousel label={heading || COLLECTIONS[type].label} seconds={puck?.isEditing ? 0 : Number(seconds)} variant={`cards b-style-${style}`}>{cards}</Carousel>
          : <ul className={`b-cards b-cards-${layout} b-style-${style}`}>{cards.map((card) => <li key={card.key}>{card}</li>)}</ul>)}
        {more}
      </>
    );
  },
};
