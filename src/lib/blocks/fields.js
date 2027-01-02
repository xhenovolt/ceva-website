import { USUAL_FRAME } from "@/lib/media/frame";
import { FREE_START } from "./place";

/**
 * The kinds of setting a block can have. Each block lists its settings once, and
 * the editor, the server checks and the starting values are all made from that list.
 */
export const text = (label, o = {}) => ({ kind: "text", label, max: 160, initial: "", ...o });
export const longText = (label, o = {}) => ({ kind: "longText", label, max: 1000, initial: "", ...o });
export const richText = (label, o = {}) => ({ kind: "richText", label, max: 50_000, initial: "", ...o });
export const link = (label, o = {}) => ({ kind: "link", label, max: 500, initial: "", ...o });
export const image = (label, o = {}) => ({ kind: "image", label, initial: null, ...o });
export const file = (label, o = {}) => ({ kind: "file", label, initial: null, ...o });
/** A video kept in the library. */
export const video = (label, o = {}) => ({ kind: "video", label, initial: null, ...o });
/** `options` maps each stored value to the words staff see. The first one is the default. */
export const choice = (label, options, o = {}) => ({ kind: "choice", label, options, initial: Object.keys(options)[0], ...o });
export const toggle = (label, o = {}) => ({ kind: "toggle", label, initial: false, ...o });
export const list = (label, fields, o = {}) => ({ kind: "list", label, fields, max: 24, initial: [], ...o });
export const group = (label, fields, o = {}) => ({ kind: "group", label, fields, ...o });
/** A space other blocks can be dropped into. */
export const slot = (label, o = {}) => ({ kind: "slot", label, initial: [], ...o });

/** A day, or a day and time, as Uganda's clock shows it. For collections only: the page editor has no box for it. */
export const when = (label, o = {}) => ({ kind: "when", label, time: false, initial: "", ...o });

/** Points to a shared section, which is edited in one place. */
export const shared = (label, o = {}) => ({ kind: "shared", label, initial: null, ...o });

/** Points to a form, which is edited under Forms. */
export const formRef = (label, o = {}) => ({ kind: "form", label, initial: null, ...o });

/** How a picture or video fits its space. Put it next to the field it is about. */
export const frame = (label, o = {}) => ({ kind: "frame", label, initial: USUAL_FRAME, ...o });

/** What turns a picture into a video. Put these next to a field called `picture`, which is then shown first. */
export const moving = {
  video: video("Video, instead of the picture"),
  videoUrl: link("Or a video address (YouTube, TikTok, Facebook, Vimeo or MP4)", { video: true }),
  frame: frame("Size and position"),
};
/** Where words stand on a picture, chosen by hand. Empty means one of the fixed places. */
export const place = (label, o = {}) => ({ kind: "place", label, initial: null, ...o });

/** How strong something is, from 0 to 100. */
export const percent = (label, o = {}) => ({ kind: "percent", label, initial: 70, ...o });

/** A place on a map: { lat, lng, zoom, name, pin }. */
export const spotOnMap = (label, o = {}) => ({ kind: "map", label, initial: null, ...o });

/** A colour like #1060B0, or nothing. */
export const colour = (label, o = {}) => ({ kind: "colour", label, initial: "", ...o });

/** What lies between a picture and the words on top of it. Without words on top, nothing ever does. */
export const shading = {
  shadeOn: choice("Shade, for words on top", { words: "Only behind the words", all: "Over the whole picture", none: "No shade" }),
  shade: percent("How dark the shade is"),
};
/** Marks a picture that is needed unless there is a video. */
export const visual = { required: true, orVideo: true };

/** Starting values for a set of fields. */
export function initialValues(fields) {
  return Object.fromEntries(
    Object.entries(fields).map(([name, f]) => [name, f.kind === "group" ? initialValues(f.fields) : structuredClone(f.initial)]),
  );
}

/** Shapes and edges of a picture that stands by itself. */
export const shapes = () => choice("Shape", { own: "As it is", "16x9": "Wide", "4x3": "Landscape", "1x1": "Square", "3x4": "Portrait" });
export const edges = () => choice("Edge", { theme: "Like the theme", square: "Square corners", round: "Round corners", circle: "Circle", shadow: "With a shadow", none: "No background behind it" });

/** Photos, videos and words that staff drag to any place on a section. */
export const placed = list("Photos, videos and words placed anywhere", {
  picture: image("Photo"),
  ...moving,
  plays: choice("The video", { self: "Plays by itself, without sound", press: "Waits for a press" }),
  words: longText("Words", { max: 400 }),
  wordSize: choice("Size of the words", { normal: "Normal", small: "Small", large: "Large", huge: "Very large" }),
  ground: colour("Colour behind the words"),
  href: link("Where a press leads (optional)"),
  shape: shapes(),
  edge: edges(),
  layer: choice("Lies", { front: "In front of the section", behind: "Behind the section’s words" }),
  phones: choice("On phones", { below: "Under the section, full width", same: "In its place, as on a computer", hide: "Not shown" }),
  spot: { kind: "free", label: "Place", initial: FREE_START },
}, { max: 12, byHand: true });

/** How much of the screen a section covers. */
export const WIDTHS_OF_SECTION = { normal: "Normal", narrow: "Narrow", wide: "Wide", full: "The whole screen, with a small margin", edge: "Edge to edge, without margins or round corners" };

/** Settings every block has. */
export const look = group("Appearance", {
  placed,
  height: choice("Least height", { auto: "As high as needed", low: "Low", medium: "Medium", high: "High", screen: "The whole screen" }),
  background: choice("Background", { plain: "Plain", shaded: "Shaded", brand: "Main colour", accent: "Highlight", glow: "Soft gradient", dusk: "Deep gradient", own: "Own colour", picture: "Own picture" }),
  colour: colour("Own background colour"),
  backPicture: image("Own background picture"),
  backShade: percent("How dark the shade on that picture is", { initial: 55 }),
  spacing: choice("Space above and below", { normal: "Normal", small: "Small", large: "Large", huge: "Very large", none: "None" }),
  width: choice("Width", WIDTHS_OF_SECTION),
  align: choice("Text position", { left: "Left", center: "Centre", right: "Right" }),
  textSize: choice("Text size", { normal: "Normal", small: "Small", large: "Large", huge: "Very large" }),
  box: choice("Box around it", { none: "None", line: "Thin line", shadow: "Shadow", panel: "Filled, with a shadow" }),
  enter: choice("How it appears", { theme: "As the rest", none: "At once", fade: "Fades in", left: "From the left", right: "From the right", zoom: "Grows" }),
  anchor: text("Name for links to this section, such as volunteer", { max: 40 }),
  show: choice("Show on", { all: "All devices", desktop: "Computers and tablets only", mobile: "Phones only" }),
  hidden: toggle("Hide this section"),
});

/** Whether a carousel moves by itself. Visitors can always pause it. */
export const autoplay = choice("Moves by itself", { 0: "No", 5: "Every 5 seconds", 7: "Every 7 seconds", 10: "Every 10 seconds", 15: "Every 15 seconds" }, { initial: "0" });
/** Videos need longer than pictures: YouTube takes a few seconds to start. Used only when the carousel moves by itself. */
export const filmStay = choice("A slide whose video plays by itself stays", { 10: "10 seconds", 0: "As long as the others", 15: "15 seconds", 20: "20 seconds", 30: "30 seconds", 60: "1 minute" }, { initial: "10" });

/** How the items of a list are drawn. */
export const cardStyle = () => choice("Look of each one", { box: "A card with a box", open: "Without a box", tile: "Touching each other, without gaps" });

/** One photo or video of a gallery. */
export const shotFields = (pictureLabel) => ({
  picture: image(pictureLabel, visual), ...moving,
  caption: text("Caption", { max: 200 }),
  about: longText("More about it", { max: 500 }),
  group: text("Group, such as Education", { max: 40 }),
});

/** Only web, email, phone and same-site links. Returns null for anything else. */
export function safeHref(value) {
  const href = String(value ?? "").trim();
  return /^(https:\/\/[^\s/]+\.[^\s]+|mailto:[^\s@]+@[^\s@]+|tel:\+?[\d-]+|\/(?![/\\])[^\s\\]*|#[\w-]+)$/i.test(href) ? href : null;
}

