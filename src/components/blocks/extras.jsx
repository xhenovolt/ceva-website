import { choice, edges, image, link, list, moving, richText, safeHref, shapes, text, visual } from "@/lib/blocks/fields";
import { RATIOS } from "@/lib/media/rules";
import { Button, Hint, Title } from "./parts";
import { hasVisual, Visual } from "./visual";

export const PictureOnly = {
  label: "One photo or video",
  category: "media",
  fields: {
    picture: image("Photo", visual),
    ...moving,
    plays: choice("The video", { self: "Plays by itself, without sound", press: "Waits for a press" }),
    shape: shapes(),
    size: choice("Width on the page", { full: "Full", large: "Three quarters", half: "Half", small: "A third" }),
    edge: edges(),
    caption: text("Caption", { max: 250 }),
    href: link("Where a press leads (optional)"),
  },
  render: (props) => {
    const { shape, size, edge, caption, href, plays, puck } = props;
    if (!hasVisual(props)) return <Hint puck={puck}>Choose a photo or video</Hint>;
    const ratio = edge === "circle" ? "1x1" : shape === "own" ? undefined : shape;
    const shown = <Visual of={props} title={caption || "Video"} ratio={ratio} silent={plays === "self"} sizes={size === "full" ? "(min-width: 76rem) 76rem, 100vw" : "(min-width: 48rem) 60vw, 100vw"} puck={puck} />;
    const target = !props.video && !props.videoUrl && safeHref(href);
    return (
      <figure className={`b-picture b-picture-${size} b-edge-${edge}`} data-shaped={ratio && "yes"} style={ratio && { "--film": RATIOS[ratio] }}>
        {target ? <a href={target}>{shown}</a> : shown}
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  },
};

/** Nothing of its own: everything on it is placed by hand. */
export const Free = {
  label: "Free space: put anything anywhere",
  category: "layout",
  fields: {},
  render: ({ look, puck }) => <div className="b-free">{!look.placed?.length && <Hint puck={puck}>Press “Place photos and videos”, and drag them anywhere</Hint>}</div>,
};

export const Buttons = {
  label: "Buttons",
  category: "layout",
  fields: {
    items: list("Button", {
      label: text("Words", { required: true, max: 40 }),
      href: link("Link", { required: true }),
      tone: choice("Style", { main: "Main colour", donate: "Donate colour", quiet: "Outline", link: "Only words" }),
    }, { required: true, max: 8 }),
    size: choice("Size", { normal: "Normal", large: "Large", small: "Small" }),
    line: choice("Arrangement", { row: "Beside each other", stack: "Under each other", fill: "As wide as the section" }),
  },
  render: ({ items, size, line, puck }) => (items.some((b) => b.label && safeHref(b.href)) ? (
    <div className={`b-actions b-buttons b-buttons-${size} b-buttons-${line}`}>{items.map((b, i) => <Button key={i} {...b} />)}</div>
  ) : <Hint puck={puck}>Add a button with words and a link</Hint>),
};

export const Tabs = {
  label: "Tabs",
  category: "lists",
  fields: {
    heading: text("Heading"),
    items: list("Tab", { title: text("Name of the tab", { required: true, max: 40 }), body: richText("Text", { required: true }) }, { required: true, max: 8 }),
  },
  // Radio buttons work with the keyboard, on phones and without any script.
  render: ({ id, heading, items, puck }) => (
    <div className="b-tabs-wrap">
      {heading && <Title>{heading}</Title>}
      {items.length ? (
        <div className="b-tabs">
          {items.map((tab, i) => [
            <input key={`r${i}`} type="radio" name={`tabs-${id}`} id={`${id}-${i}`} defaultChecked={i === 0} className="sr-only" />,
            <label key={`l${i}`} htmlFor={`${id}-${i}`}>{tab.title || <Hint puck={puck}>Name</Hint>}</label>,
            <div key={`b${i}`} className="b-tab b-prose">{tab.body}</div>,
          ])}
        </div>
      ) : <Hint puck={puck}>Add a tab</Hint>}
    </div>
  ),
};

export const Table = {
  label: "Table",
  category: "lists",
  fields: {
    heading: text("Heading"),
    head: text("Names of the columns, with | between them", { required: true, max: 300 }),
    rows: list("Row", { cells: text("Cells, with | between them", { required: true, max: 600 }) }, { required: true, max: 60 }),
  },
  render: ({ heading, head, rows, puck }) => {
    const cells = (line) => line.split("|").map((c) => c.trim());
    const names = cells(head);
    return (
      <div>
        {heading && <Title>{heading}</Title>}
        {head && rows.length ? (
          // Wide tables scroll inside their own box, also with the keyboard.
          <div className="b-table" tabIndex={0} role="region" aria-label={heading || "Table"}>
            <table>
              <thead><tr>{names.map((n, i) => <th key={i} scope="col">{n}</th>)}</tr></thead>
              <tbody>{rows.map((row, i) => <tr key={i}>{names.map((_, n) => <td key={n}>{cells(row.cells)[n] ?? ""}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <Hint puck={puck}>Write the names of the columns, for example: Day | Place | Time. Then add rows</Hint>}
      </div>
    );
  },
};
