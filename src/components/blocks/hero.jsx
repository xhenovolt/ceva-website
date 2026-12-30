import { autoplay, choice, image, link, list, longText, text } from "@/lib/blocks/fields";
import { Carousel } from "./carousel";
import { Button, Heading, Hint, Picture } from "./parts";

export const Hero = {
  label: "Page opening",
  category: "main",
  fields: {
    heading: text("Heading", { required: true }),
    intro: longText("Introduction", { max: 400 }),
    picture: image("Picture"),
    layout: choice("Layout", { beside: "Picture beside the words", below: "Picture below the words", plain: "Words only" }),
    mainLabel: text("Main button", { max: 40 }),
    mainLink: link("Main button link"),
    mainTone: choice("Main button style", { main: "Main colour", donate: "Donate colour" }),
    otherLabel: text("Second button", { max: 40 }),
    otherLink: link("Second button link"),
  },
  render: ({ heading, intro, picture, layout, mainLabel, mainLink, mainTone, otherLabel, otherLink, secondary, puck }) => (
    <div className={`b-hero b-hero-${layout}`}>
      <div className="b-hero-words">
        <Heading as={secondary ? "h2" : "h1"} puck={puck}>{heading}</Heading>
        {intro && <p className="b-lead">{intro}</p>}
        <div className="b-actions">
          <Button href={mainLink} label={mainLabel} tone={mainTone} />
          <Button href={otherLink} label={otherLabel} tone="quiet" />
        </div>
      </div>
      {layout !== "plain" && (
        <Picture media={picture} puck={puck} priority={!secondary} ratio={layout === "below" ? "16x9" : "4x3"} sizes={layout === "below" ? "(min-width: 72rem) 72rem, 100vw" : "(min-width: 48rem) 50vw, 100vw"} />
      )}
    </div>
  ),
};

export const Slides = {
  label: "Opening carousel",
  category: "main",
  fields: {
    label: text("What the slides show", { required: true, max: 80 }),
    seconds: autoplay,
    items: list("Slides", {
      heading: text("Heading", { required: true, max: 100 }), body: longText("Text", { max: 260 }), picture: image("Picture"),
      buttonLabel: text("Button", { max: 40 }), buttonLink: link("Button link"),
    }, { required: true, max: 6 }),
  },
  render: ({ label, seconds, items, secondary, puck }) => (
    <>
      {!items.length && <Hint puck={puck}>Add a slide in the panel on the right</Hint>}
      <Carousel label={label || "Highlights"} seconds={puck?.isEditing ? 0 : Number(seconds)} variant="slides">
        {items.map((item, i) => (
          <div key={i} className={`b-slide${item.picture ? "" : " b-slide-plain"}`}>
            {item.picture && <Picture media={item.picture} ratio="16x9" priority={!secondary && i === 0} sizes="100vw" />}
            <div className="b-slide-words">
              <Heading as={!secondary && i === 0 ? "h1" : "h2"} puck={puck}>{item.heading}</Heading>
              {item.body && <p className="b-lead">{item.body}</p>}
              <Button href={item.buttonLink} label={item.buttonLabel} />
            </div>
          </div>
        ))}
      </Carousel>
    </>
  ),
};
