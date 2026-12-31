import { autoplay, choice, link, text } from "@/lib/blocks/fields";
import { COLLECTIONS } from "@/lib/collections";
import { Carousel } from "./carousel";
import { Button, Hint, Picture } from "./parts";

export const Entries = {
  label: "News, events and other entries",
  category: "lists",
  fields: {
    heading: text("Heading"),
    type: choice("What to show", Object.fromEntries(Object.entries(COLLECTIONS).map(([key, c]) => [key, c.label])), { entryType: true }),
    which: choice("If events: which ones", { coming: "Coming up", past: "Already past", all: "All" }),
    people: choice("If people: which ones", { all: "Everyone", team: "Team", board: "Board" }),
    order: choice("Order", { usual: "Usual order", reverse: "The other way round", title: "A to Z" }),
    limit: choice("How many at most", { 3: "3", 6: "6", 12: "12", 48: "48" }, { initial: "6" }),
    layout: choice("Layout", { carousel: "Carousel", grid: "Side by side", rows: "One per row" }),
    seconds: autoplay,
    empty: text("Words when there is nothing to show", { max: 200, initial: "Nothing here just now. Please look again soon." }),
    moreLabel: text("Button", { max: 40 }),
    moreLink: link("Button link"),
  },
  // `items` is chosen from the live entries, see `pickEntries`.
  render: ({ heading, type, layout, seconds, items = [], empty, moreLabel, moreLink, puck }) => {
    const cards = items.map((item, i) => (
      <article key={item.href ?? i} className="b-card">
        {item.picture && <Picture media={item.picture} ratio={type === "team" ? "1x1" : "4x3"} sizes="(min-width: 48rem) 24rem, 100vw" />}
        <div>
          <h3>{item.href ? <a href={item.href}>{item.title}</a> : item.title}</h3>
          <p className="b-meta">{item.meta.join(" · ")}</p>
          {item.summary && <p>{item.summary}</p>}
        </div>
      </article>
    ));
    return (
      <>
        {heading && <h2>{heading}</h2>}
        {!items.length && (empty ? <p>{empty}</p> : <Hint puck={puck}>Nothing to show yet</Hint>)}
        {items.length > 0 && (layout === "carousel"
          ? <Carousel label={heading || COLLECTIONS[type].label} seconds={puck?.isEditing ? 0 : Number(seconds)}>{cards}</Carousel>
          : <ul className={`b-cards b-cards-${layout}`}>{cards.map((card) => <li key={card.key}>{card}</li>)}</ul>)}
        {moreLabel && moreLink && <p className="b-more"><Button href={moreLink} label={moreLabel} /></p>}
      </>
    );
  },
};
