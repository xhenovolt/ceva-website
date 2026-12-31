import { choice, image, link, slot, text, video } from "@/lib/blocks/fields";
import { Hint } from "./parts";
import { hasVisual, Visual } from "./visual";

export const Video = {
  label: "Video",
  category: "media",
  fields: {
    title: text("What the video shows", { required: true, max: 140 }),
    url: link("Video address (YouTube, TikTok, Facebook, Vimeo or MP4)", { required: true, orVideo: true, video: true }),
    video: video("Or a video from the library"),
    picture: image("Picture shown first"),
  },
  render: ({ title, url, video: film, picture, puck }) => {
    if (!hasVisual({ video: film, videoUrl: url })) return <Hint puck={puck}>Choose a video, or paste the address of one</Hint>;
    return (
      <figure className="b-video">
        <Visual of={{ picture, video: film, videoUrl: url }} title={title} ratio="16x9" />
        {title && <figcaption>{title}</figcaption>}
      </figure>
    );
  },
};

export const Columns = {
  label: "Columns",
  category: "layout",
  fields: {
    layout: choice("Layout", { two: "Two equal", three: "Three equal", wideLeft: "Wide left", wideRight: "Wide right" }),
    first: slot("First column"),
    second: slot("Second column"),
    third: slot("Third column"),
  },
  render: ({ layout, first: First, second: Second, third: Third }) => (
    <div className={`b-columns b-columns-${layout}`}>
      <First className="b-column" />
      <Second className="b-column" />
      {layout === "three" && <Third className="b-column" />}
    </div>
  ),
};

export const Divider = {
  label: "Line or gap",
  category: "layout",
  fields: { style: choice("Style", { line: "Line", star: "Star", gap: "Empty gap" }) },
  render: ({ style }) => (style === "gap" ? <div className="b-gap" /> : <hr className={`b-rule b-rule-${style}`} />),
};
