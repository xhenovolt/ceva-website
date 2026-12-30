import { choice, link, slot, text, videoEmbed } from "@/lib/blocks/fields";
import { Hint } from "./parts";

export const Video = {
  label: "Video",
  category: "media",
  fields: {
    title: text("What the video shows", { required: true, max: 140 }),
    url: link("YouTube or Vimeo address", { required: true, video: true }),
  },
  render: ({ title, url, puck }) => {
    const src = videoEmbed(url);
    if (!src) return <Hint puck={puck}>Paste a YouTube or Vimeo address</Hint>;
    return (
      <figure className="b-video">
        <iframe src={src} title={title || "Video"} loading="lazy" allow="fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />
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
