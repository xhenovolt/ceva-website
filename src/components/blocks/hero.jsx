import { autoplay, choice, filmStay, image, link, list, longText, moving, place as spot, shading, text } from "@/lib/blocks/fields";
import { placing, STARTS } from "@/lib/blocks/place";
import { Carousel } from "./carousel";
import { Button, Heading, Hint } from "./parts";
import { hasVisual, shadeOf, Visual } from "./visual";

/** Who starts a video. */
const plays = choice("How a video plays (library and YouTube)", { silent: "By itself, without sound", press: "When someone presses play, with sound" });
const OVER = new Set(["top", "center", "bottom", "free"]);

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
    phones: choice("Words on top, on phones", { over: "Stay on top", under: "Go under the picture" }),
    place: spot("Exact place of words on top"),
    ...shading,
    mainLabel: text("Main button", { max: 40 }),
    mainLink: link("Main button link"),
    mainTone: choice("Main button style", { main: "Main colour", donate: "Donate colour" }),
    otherLabel: text("Second button", { max: 40 }),
    otherLink: link("Second button link"),
  },
  render: ({ heading, intro, picture, video, videoUrl, frame, plays: how, place: put, shadeOn, shade, layout, phones, mainLabel, mainLink, mainTone, otherLabel, otherLink, secondary, puck }) => {
    const words = (
      <div className="b-hero-words" data-words={layout === "over" || undefined}>
        <Heading as={secondary ? "h2" : "h1"} puck={puck}>{heading}</Heading>
        {intro && <p className="b-lead">{intro}</p>}
        <div className="b-actions">
          <Button href={mainLink} label={mainLabel} tone={mainTone} />
          <Button href={otherLink} label={otherLabel} tone="quiet" />
        </div>
      </div>
    );
    return (
    <div className={`b-hero b-hero-${layout}${layout === "over" && phones === "under" ? " b-phones-under" : ""}${layout === "over" ? shadeOf({ shadeOn, shade }).className : ""}`} style={layout === "over" ? shadeOf({ shadeOn, shade }).style : undefined}>
      {layout === "over" && put ? <div {...placing(put)}>{words}</div> : words}
      {layout !== "plain" && (
        <Visual of={{ picture, video, videoUrl, frame }} title={heading} silent={how === "silent"} puck={puck} priority={!secondary} ratio={layout === "below" || layout === "over" ? "16x9" : "4x3"} sizes={layout === "below" || layout === "over" ? "(min-width: 72rem) 72rem, 100vw" : "(min-width: 48rem) 50vw, 100vw"} />
      )}
    </div>
    );
  },
};

export const Slides = {
  label: "Opening carousel",
  category: "main",
  fields: {
    label: text("What the slides show", { required: true, max: 80 }),
    seconds: autoplay,
    filmSeconds: filmStay,
    height: choice("Height", { normal: "Normal", short: "Short", full: "Fills the screen" }),
    items: list("Slides", {
      heading: text("Heading (optional with a picture or video)", { required: true, orVisual: true, max: 100 }), body: longText("Text", { max: 260 }), picture: image("Picture"), ...moving, plays,
      words: choice("Where the words go", {
        left: "Beside the picture, on the left", right: "Beside the picture, on the right", bottom: "On top of the picture, at the bottom",
        center: "On top of the picture, in the middle", top: "On top of the picture, at the top", free: "On top of the picture, where I put them", under: "Under the picture", none: "No words, only read aloud",
      }),
      place: spot("Exact place of words on top"),
      ...shading,
      edge: choice("Edge of a picture beside words", { clear: "Clear", fade: "Soft fade" }),
      buttonLabel: text("Button", { max: 40 }), buttonLink: link("Button link"), otherLabel: text("Second button", { max: 40 }), otherLink: link("Second button link"),
    }, { required: true, max: 6 }),
  },
  render: ({ label, seconds, filmSeconds, height, items, secondary, puck }) => (
    <>
      {!items.length && <Hint puck={puck}>Add a slide in the panel on the right</Hint>}
      <Carousel label={label || "Highlights"} seconds={puck?.isEditing ? 0 : Number(seconds)} filmSeconds={Number(filmSeconds)} variant={`slides b-high-${height}`}>
        {items.map((item, i) => {
          const shown = hasVisual(item);
          const first = !secondary && i === 0;
          // A picture or video can stand alone. The page still needs its main heading, which is then only read aloud.
          const silent = shown && !item.heading && !item.body && !item.buttonLabel && !item.otherLabel;
          const place = silent ? "none" : item.words;
          const over = OVER.has(place) ? shadeOf(item) : null;
          const box = place === "free" ? placing(item.place ?? STARTS.bottom) : null;
          return (
          <div key={i} className={`b-slide b-slide-${place} b-edge-${item.edge}${over ? ` b-slide-over${over.className}` : ""}${shown ? "" : " b-slide-plain"}`} style={over?.style}>
            {shown && <Visual of={item} title={item.heading || label} silent={item.plays === "silent"} ratio={slideShape(place)} priority={first} sizes="100vw" />}
            {(!silent || first) && (
              <div className={`b-slide-words${box ? ` ${box.className}` : ""}`} style={box?.style}>
                <div className="b-slide-text" data-words>
                  {item.heading || !first ? <Heading puck={shown ? undefined : puck} as={first ? "h1" : "h2"}>{item.heading}</Heading> : <h1 className="sr-only">{label || "CEVA"}</h1>}
                  {item.body && <p className="b-lead">{item.body}</p>}
                  {(item.buttonLabel || item.otherLabel) && (
                    <div className="b-actions">
                      <Button href={item.buttonLink} label={item.buttonLabel} />
                      <Button href={item.otherLink} label={item.otherLabel} tone="quiet" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          );
        })}
      </Carousel>
    </>
  ),
};
