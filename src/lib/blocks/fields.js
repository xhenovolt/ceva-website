import { USUAL_FRAME } from "@/lib/media/frame";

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

/** Settings every block has. */
export const look = group("Appearance", {
  background: choice("Background", { plain: "Plain", shaded: "Shaded", brand: "Main colour", accent: "Highlight", glow: "Soft gradient", dusk: "Deep gradient" }),
  spacing: choice("Space above and below", { normal: "Normal", small: "Small", large: "Large", none: "None" }),
  width: choice("Width", { normal: "Normal", narrow: "Narrow", wide: "Wide" }),
  align: choice("Text position", { left: "Left", center: "Centre" }),
  show: choice("Show on", { all: "All devices", desktop: "Computers and tablets only", mobile: "Phones only" }),
  hidden: toggle("Hide this section"),
});

/** Whether a carousel moves by itself. Visitors can always pause it. */
export const autoplay = choice("Moves by itself", { 0: "No", 5: "Every 5 seconds", 7: "Every 7 seconds", 10: "Every 10 seconds", 15: "Every 15 seconds" }, { initial: "0" });
/** Videos need longer than pictures: YouTube takes a few seconds to start. Used only when the carousel moves by itself. */
export const filmStay = choice("A slide whose video plays by itself stays", { 10: "10 seconds", 0: "As long as the others", 15: "15 seconds", 20: "20 seconds", 30: "30 seconds", 60: "1 minute" }, { initial: "10" });

/** Only web, email, phone and same-site links. Returns null for anything else. */
export function safeHref(value) {
  const href = String(value ?? "").trim();
  return /^(https:\/\/[^\s/]+\.[^\s]+|mailto:[^\s@]+@[^\s@]+|tel:\+?[\d-]+|\/(?![/\\])[^\s\\]*|#[\w-]+)$/i.test(href) ? href : null;
}

