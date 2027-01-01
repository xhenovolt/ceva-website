import { choice, image, link, longText, moving, richText, text, visual } from "@/lib/blocks/fields";
import { Button, Heading, Hint, Picture, Title } from "./parts";
import { Visual } from "./visual";

export const RichText = {
  label: "Text",
  category: "main",
  fields: { heading: text("Heading"), body: richText("Text", { required: true }) },
  render: ({ heading, body, puck }) => (
    <div className="b-prose">
      {heading && <Title>{heading}</Title>}
      {body || <Hint puck={puck}>Write your text in the panel on the right</Hint>}
    </div>
  ),
};

export const ImageText = {
  label: "Picture or video, and text",
  category: "main",
  fields: {
    heading: text("Heading"),
    body: richText("Text", { required: true }),
    picture: image("Picture", visual),
    ...moving,
    side: choice("Picture position", { left: "Left", right: "Right" }),
    shape: choice("Picture shape", { "4x3": "Landscape", "1x1": "Square", "3x4": "Portrait" }),
    buttonLabel: text("Button", { max: 40 }),
    buttonLink: link("Button link"),
  },
  render: ({ heading, body, picture, video, videoUrl, frame, side, shape, buttonLabel, buttonLink, puck }) => (
    <div className={`b-split b-split-${side}`}>
      <Visual of={{ picture, video, videoUrl, frame }} title={heading} ratio={shape} puck={puck} sizes="(min-width: 48rem) 50vw, 100vw" />
      <div className="b-prose">
        {heading && <Title>{heading}</Title>}
        {body || <Hint puck={puck}>Write your text in the panel on the right</Hint>}
        <Button href={buttonLink} label={buttonLabel} />
      </div>
    </div>
  ),
};

export const Quote = {
  label: "Quotation",
  category: "main",
  fields: {
    quote: longText("Words", { required: true, max: 600 }),
    name: text("Who said it", { max: 80, help: "Never a child's full name." }),
    role: text("About them", { max: 120 }),
    picture: image("Picture"),
  },
  render: ({ quote, name, role, picture, puck }) => (
    <figure className="b-quote">
      {picture && <Picture media={picture} ratio="1x1" sizes="8rem" />}
      <blockquote>{quote || <Hint puck={puck}>Write the quotation</Hint>}</blockquote>
      {(name || role) && <figcaption>{name && <strong>{name}</strong>}{role && <span>{role}</span>}</figcaption>}
    </figure>
  ),
};

export const CallToAction = {
  label: "Call to action",
  category: "main",
  fields: {
    heading: text("Heading", { required: true }),
    body: longText("Text", { max: 400 }),
    buttonLabel: text("Button", { required: true, max: 40 }),
    buttonLink: link("Button link", { required: true }),
    tone: choice("Button style", { main: "Main colour", donate: "Donate colour" }),
  },
  render: ({ heading, body, buttonLabel, buttonLink, tone, puck }) => (
    <div className="b-cta">
      <div>
        <Heading puck={puck}>{heading}</Heading>
        {body && <p>{body}</p>}
      </div>
      <Button href={buttonLink} label={buttonLabel} tone={tone} />
      {!(buttonLabel && buttonLink) && <Hint puck={puck}>Add a button and its link</Hint>}
    </div>
  ),
};
