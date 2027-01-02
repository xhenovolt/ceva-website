import { autoplay, cardStyle, choice, file, filmStay, image, link, list, longText, moving, place as spot, shading, shotFields, text, toggle } from "@/lib/blocks/fields";
import { groupsOf, readGroup } from "@/lib/blocks/groups";
import { placing } from "@/lib/blocks/place";
import { videoSource } from "@/lib/media/address";
import { mediaUrl } from "@/lib/media/rules";
import { BigPictures } from "./big-pictures";
import { Carousel } from "./carousel";
import { Chooser } from "./chooser";
import { Icon, ICON_CHOICES } from "./icons";
import { Button, Heading, Hint, Picture, Title } from "./parts";
import { hasVisual, shadeOf, Visual } from "./visual";

const words = choice("Where the words go", { below: "Below the picture", over: "On top of the picture" });

const heading = text("Heading");
const ICONS = new Set(Object.keys(ICON_CHOICES).slice(1));

export const Cards = {
  label: "Cards",
  category: "lists",
  fields: {
    heading,
    layout: choice("Layout", { grid: "Side by side", carousel: "Carousel", rows: "One per row", lifted: "Side by side, over the opening carousel" }),
    style: cardStyle(),
    words,
    place: spot("Exact place of words on top"),
    ...shading,
    seconds: autoplay,
    filmSeconds: filmStay,
    items: list("Cards", {
      title: text("Title", { required: true, max: 100 }), body: longText("Text", { max: 400 }), icon: choice("Icon", ICON_CHOICES), picture: image("Picture"), ...moving,
      linkLabel: text("Link words", { max: 60 }), href: link("Link"),
    }, { required: true, max: 12 }),
  },
  render: ({ heading: title, layout, style, words: place, place: put, shadeOn, shade, seconds, filmSeconds, items, puck }) => {
    const over = place === "over" ? shadeOf({ shadeOn, shade }) : null;
    const box = over && put ? placing(put) : null;
    const cards = items.map((item, i) => {
      const words = (
            <>
              {ICONS.has(item.icon) && <span className="b-icon"><Icon name={item.icon} size={28} /></span>}
              <Heading as={title ? "h3" : "h2"} puck={puck} hint="Card title">{item.title}</Heading>
              {item.body && <p>{item.body}</p>}
              <Button href={item.href} label={item.linkLabel} tone="link" />
            </>
      );
      return (
          <article key={i} className={`b-card${ICONS.has(item.icon) ? " b-card-icon" : ""}${over && hasVisual(item) ? ` b-card-over${over.className}` : ""}`} style={over?.style}>
            {hasVisual(item) && <Visual of={item} title={item.title} ratio={place === "over" ? "3x4" : "4x3"} sizes="(min-width: 48rem) 24rem, 100vw" />}
            {box && hasVisual(item) ? <div {...box}><div className="b-over-text" data-words>{words}</div></div> : <div>{words}</div>}
          </article>
      );
    });
    return (
      <>
        {title && <Title>{title}</Title>}
        {!items.length && <Hint puck={puck}>Add a card in the panel on the right</Hint>}
        {layout === "carousel"
          ? <Carousel label={title || "Cards"} seconds={puck?.isEditing ? 0 : Number(seconds)} filmSeconds={Number(filmSeconds)} variant={`cards b-style-${style}`}>{cards}</Carousel>
          : <ul className={`b-cards b-cards-${layout} b-style-${style}`}>{cards.map((card, i) => <li key={i}>{card}</li>)}</ul>}
      </>
    );
  },
};

export const Numbers = {
  label: "Impact numbers",
  category: "lists",
  fields: {
    heading,
    items: list("Numbers", {
      value: text("Number", { required: true, max: 20 }), label: text("What it counts", { required: true, max: 140 }),
    }, { required: true, max: 8 }),
    source: text("Where the numbers come from", { max: 200 }),
  },
  render: ({ heading: title, items, source, puck }) => (
    <>
      {title && <Title>{title}</Title>}
      {!items.length && <Hint puck={puck}>Add a number CEVA can prove</Hint>}
      <dl className="b-numbers">
        {items.map((item, i) => <div key={i}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
      </dl>
      {source && <p className="b-note">{source}</p>}
    </>
  ),
};

export const Timeline = {
  label: "Timeline",
  category: "lists",
  fields: {
    heading,
    items: list("Moments", {
      when: text("When", { required: true, max: 40 }), title: text("What happened", { required: true, max: 120 }), body: longText("Details", { max: 500 }),
    }, { required: true }),
  },
  render: ({ heading: title, items, puck }) => (
    <>
      {title && <Title>{title}</Title>}
      {!items.length && <Hint puck={puck}>Add a moment in the panel on the right</Hint>}
      <ol className="b-timeline">
        {items.map((item, i) => (
          <li key={i}><span className="b-when">{item.when}</span><h3>{item.title}</h3>{item.body && <p>{item.body}</p>}</li>
        ))}
      </ol>
    </>
  ),
};

export const Questions = {
  label: "Questions and answers",
  category: "lists",
  fields: {
    heading,
    items: list("Questions", {
      question: text("Question", { required: true, max: 200 }), answer: longText("Answer", { required: true, max: 2000 }),
    }, { required: true }),
  },
  render: ({ heading: title, items, puck }) => (
    <>
      {title && <Title>{title}</Title>}
      {!items.length && <Hint puck={puck}>Add a question in the panel on the right</Hint>}
      <div className="b-questions">
        {items.map((item, i) => <details key={i}><summary>{item.question}</summary><p>{item.answer}</p></details>)}
      </div>
    </>
  ),
};

export const Gallery = {
  label: "Gallery",
  category: "media",
  fields: {
    heading,
    intro: longText("Introduction", { max: 600 }),
    layout: choice("Layout", { carousel: "Carousel", grid: "Grid", mosaic: "Mosaic, some larger", wide: "Carousel, one large at a time" }),
    choose: toggle("Buttons to choose photos, videos or a group", { initial: true }),
    words,
    place: spot("Exact place of words on top"),
    ...shading,
    seconds: autoplay,
    filmSeconds: filmStay,
    items: list("Pictures and videos", shotFields("Picture"), { required: true, max: 100 }),
  },
  render: ({ heading: title, intro, layout, choose, words: place, place: put, shadeOn = "words", shade = 70, seconds, filmSeconds, items, puck }) => {
    const wide = layout === "wide", carousel = wide || layout === "carousel";
    // The pictures of a mosaic touch each other's rows, so its words are always on top.
    const over = place === "over" || layout === "mosaic" ? shadeOf({ shadeOn, shade }) : null;
    const box = over && put ? placing(put) : null;
    const shown = items.filter((item) => hasVisual(item) || puck?.isEditing);
    const isFilm = (item) => Boolean(item.video || videoSource(item.videoUrl));
    const pictures = shown.map((item, i) => {
      const film = isFilm(item), group = readGroup(item.group);
      const said = (item.caption || item.about || group) && (
        <>
          {group && <span className="b-group">{group}</span>}
          {item.caption && <strong>{item.caption}</strong>}
          {item.about && <span className="b-about">{item.about}</span>}
        </>
      );
      return (
        <figure key={i} className={over ? `b-figure-over${said ? over.className : ""}` : "b-can-grow"} style={over?.style}>
          <Visual of={item} title={item.caption} ratio={wide ? "16x9" : "4x3"} puck={puck} sizes={wide ? "100vw" : "(min-width: 48rem) 40rem, 90vw"} />
          {item.picture && !film && !puck?.isEditing && <a className="b-big" data-big href={mediaUrl(item.picture.id, { w: 1920, v: item.picture.v })} data-alt={item.picture.alt} data-w={item.picture.width || 4} data-h={item.picture.height || 3} data-linked={item.picture.linked || undefined} data-caption={item.caption || undefined} data-about={item.about || undefined} aria-label={`See it large: ${item.picture.alt || item.caption || "picture"}`} />}
          {said && (box ? <figcaption {...box}><span className="b-over-text" data-words>{said}</span></figcaption> : <figcaption>{said}</figcaption>)}
        </figure>
      );
    });
    const tags = shown.map((item) => ({ film: isFilm(item), group: readGroup(item.group).toLowerCase() }));
    return (
      <>
        {title && <Title>{title}</Title>}
        {intro && <p className="b-lead b-gallery-intro">{intro}</p>}
        {!items.length && <Hint puck={puck}>Add pictures in the panel on the right</Hint>}
        <BigPictures>
          <Chooser
            groups={choose ? groupsOf(shown) : []} tags={tags} kinds={Boolean(choose) && tags.some((t) => t.film) && tags.some((t) => !t.film)} layout={layout}
            carousel={carousel && { label: title || "Pictures", seconds: puck?.isEditing ? 0 : Number(seconds), filmSeconds: Number(filmSeconds), variant: wide ? "wide" : "cards" }}
          >{pictures}</Chooser>
        </BigPictures>
      </>
    );
  },
};

export const Testimonials = {
  label: "Testimonials",
  category: "lists",
  fields: {
    heading,
    seconds: autoplay,
    items: list("Testimonials", {
      quote: longText("Their words", { required: true, max: 700 }),
      name: text("Name", { required: true, max: 80 }), role: text("About them", { max: 120 }), picture: image("Picture"), ...moving,
    }, { required: true }),
  },
  render: ({ heading: title, seconds, items, puck }) => (
    <>
      {title && <Title>{title}</Title>}
      {!items.length && <Hint puck={puck}>Add words someone really gave CEVA, with their agreement</Hint>}
      <Carousel label={title || "Testimonials"} seconds={puck?.isEditing ? 0 : Number(seconds)} variant="quotes">
        {items.map((item, i) => (
          <figure key={i} className="b-testimonial">
            {(item.video || item.videoUrl) && <Visual of={{ ...item, picture: null }} title={`${item.name}, in their own words`} />}
            <blockquote>{item.quote}</blockquote>
            <figcaption>
              {item.picture && <Picture media={item.picture} ratio="1x1" sizes="4rem" />}
              <span><strong>{item.name}</strong>{item.role && <span>{item.role}</span>}</span>
            </figcaption>
          </figure>
        ))}
      </Carousel>
    </>
  ),
};

export const Downloads = {
  label: "Documents",
  category: "media",
  fields: {
    heading,
    items: list("Documents", { title: text("Title", { required: true, max: 140 }), document: file("PDF", { required: true }) }, { required: true }),
  },
  render: ({ heading: title, items, puck }) => (
    <>
      {title && <Title>{title}</Title>}
      {!items.length && <Hint puck={puck}>Add a document in the panel on the right</Hint>}
      <ul className="b-downloads">
        {items.map((item, i) => item.document
          ? <li key={i}><a href={mediaUrl(item.document.id)}>{item.title || item.document.filename} <span>(PDF)</span></a></li>
          : <li key={i}><Hint puck={puck}>Choose a PDF</Hint></li>)}
      </ul>
    </>
  ),
};
