import { autoplay, choice, image, link, list, longText, moving, text } from "@/lib/blocks/fields";
import { Carousel } from "./carousel";
import { Button, Heading, Hint } from "./parts";
import { hasVisual, Visual } from "./visual";

/** Who starts a video. */
const plays = choice("How a video plays (library and YouTube)", { silent: "By itself, without sound", press: "When someone presses play, with sound" });
/** Darkens a picture so that words on top of it can be read. */
const shade = choice("Shade behind words on top", { normal: "Medium", strong: "Dark", light: "Light" });
const OVER = new Set(["top", "center", "bottom"]);

/** Beside the words, a picture gets about half the slide, which is nearly square. */
export const slideShape = (words) => (words === "left" || words === "right" ? "4x3" : "16x9");

export const Hero = {
  label: "Page opening",
  category: "main",
  fields: {
    heading: text("Heading", { required: true }),
    intro: longText("Introduction", { max: 400 }),
    picture: image("Picture"),
    ...moving,
    plays,
    layout: choice("Layout", { beside: "Picture beside the words", below: "Picture below the words", over: "Words on top of the picture", plain: "Words only" }),
    shade,
    mainLabel: text("Main button", { max: 40 }),
    mainLink: link("Main button link"),
    mainTone: choice("Main button style", { main: "Main colour", donate: "Donate colour" }),
    otherLabel: text("Second button", { max: 40 }),
    otherLink: link("Second button link"),
  },
  render: ({ heading, intro, picture, video, videoUrl, frame, plays: how, shade: dark, layout, mainLabel, mainLink, mainTone, otherLabel, otherLink, secondary, puck }) => (
    <div className={`b-hero b-hero-${layout}${layout === "over" ? ` b-shade-${dark}` : ""}`}>
      <div className="b-hero-words">
        <Heading as={secondary ? "h2" : "h1"} puck={puck}>{heading}</Heading>
        {intro && <p className="b-lead">{intro}</p>}
        <div className="b-actions">
          <Button href={mainLink} label={mainLabel} tone={mainTone} />
          <Button href={otherLink} label={otherLabel} tone="quiet" />
        </div>
      </div>
      {layout !== "plain" && (
        <Visual of={{ picture, video, videoUrl, frame }} title={heading} silent={how === "silent"} puck={puck} priority={!secondary} ratio={layout === "below" || layout === "over" ? "16x9" : "4x3"} sizes={layout === "below" || layout === "over" ? "(min-width: 72rem) 72rem, 100vw" : "(min-width: 48rem) 50vw, 100vw"} />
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
    height: choice("Height", { normal: "Normal", short: "Short", full: "Fills the screen" }),
    items: list("Slides", {
      heading: text("Heading", { required: true, max: 100 }), body: longText("Text", { max: 260 }), picture: image("Picture"), ...moving, plays,
      words: choice("Where the words go", {
        left: "Beside the picture, on the left", right: "Beside the picture, on the right", bottom: "On top of the picture, at the bottom",
        center: "On top of the picture, in the middle", top: "On top of the picture, at the top", under: "Under the picture", none: "Not shown, only read aloud",
      }),
      shade,
      buttonLabel: text("Button", { max: 40 }), buttonLink: link("Button link"), otherLabel: text("Second button", { max: 40 }), otherLink: link("Second button link"),
    }, { required: true, max: 6 }),
  },
  render: ({ label, seconds, height, items, secondary, puck }) => (
    <>
      {!items.length && <Hint puck={puck}>Add a slide in the panel on the right</Hint>}
      <Carousel label={label || "Highlights"} seconds={puck?.isEditing ? 0 : Number(seconds)} variant={`slides b-high-${height}`}>
        {items.map((item, i) => (
          <div key={i} className={`b-slide b-slide-${item.words}${OVER.has(item.words) ? ` b-slide-over b-shade-${item.shade}` : ""}${hasVisual(item) ? "" : " b-slide-plain"}`}>
            {hasVisual(item) && <Visual of={item} title={item.heading} silent={item.plays === "silent"} ratio={slideShape(item.words)} priority={!secondary && i === 0} sizes="100vw" />}
            <div className="b-slide-words">
              <Heading as={!secondary && i === 0 ? "h1" : "h2"} puck={puck}>{item.heading}</Heading>
              {item.body && <p className="b-lead">{item.body}</p>}
              <div className="b-actions">
                <Button href={item.buttonLink} label={item.buttonLabel} />
                <Button href={item.otherLink} label={item.otherLabel} tone="quiet" />
              </div>
            </div>
          </div>
        ))}
      </Carousel>
    </>
  ),
};
