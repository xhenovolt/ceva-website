/**
 * What the editor shows about each block: a small drawing and a plain line of words.
 * A drawing is a list of shapes on a card of 48 by 32: kind, x, y, width, height.
 * p picture, h heading, t words, b button, o outline, a accent, d dot.
 */
export const ABOUT = {
  Hero: { says: "The first thing on a page: heading, words, buttons and a picture or video", draw: "h4,8,18,4 t4,15,16,2 t4,19,13,2 b4,24,9,4 p26,5,18,22" },
  Slides: { says: "Large pictures or videos that change, with words on them", draw: "p4,4,40,20 h9,9,16,4 t9,15,12,2 b20,27,8,2 d31,28,1,1 d16,28,1,1" },
  RichText: { says: "A heading and paragraphs, with lists and links", draw: "h6,6,20,4 t6,14,36,2 t6,18,36,2 t6,22,32,2 t6,26,22,2" },
  ImageText: { says: "A picture or video on one side and words on the other", draw: "p4,6,18,20 h26,8,16,4 t26,15,18,2 t26,19,18,2 t26,23,12,2" },
  Quote: { says: "Words someone said, large, with their name", draw: "a6,6,3,20 t13,8,28,3 t13,14,26,3 t13,20,18,3 h13,26,10,2" },
  CallToAction: { says: "A short invitation with one large button", draw: "o4,7,40,18 h8,12,16,4 t8,18,13,2 b30,13,10,6" },
  Donate: { says: "Bank, mobile money and PayPal details, once they are checked", draw: "a19,4,10,5 o4,12,18,15 o26,12,18,15 t7,16,10,2 t7,20,12,2 t29,16,10,2 t29,20,12,2" },
  Campaign: { says: "The picture, target and progress of the campaign that is running", draw: "p4,5,18,22 h26,7,16,4 t26,14,18,2 o26,19,18,4 a26,19,10,4" },
  Share: { says: "WhatsApp, Facebook and other buttons for passing the page on", draw: "h12,7,24,3 a8,16,7,7 b18,16,7,7 a28,16,7,7 b38,16,7,7" },
  Form: { says: "A form that people fill in. It arrives in the Inbox", draw: "t8,4,12,2 o8,7,32,6 t8,16,12,2 o8,19,32,6 b8,28,10,3" },
  Cards: { says: "Several boxes beside each other, each with a picture, words and a link", draw: "o3,5,13,22 p3,5,13,9 t5,17,9,2 t5,21,7,2 o18,5,13,22 p18,5,13,9 t20,17,9,2 t20,21,7,2 o33,5,13,22 p33,5,13,9 t35,17,9,2 t35,21,7,2" },
  Entries: { says: "News, events, stories and others. New ones appear by themselves", draw: "p4,4,10,7 h17,5,20,2 t17,8,26,2 p4,13,10,7 h17,14,16,2 t17,17,26,2 p4,22,10,7 h17,23,18,2 t17,26,26,2" },
  Testimonials: { says: "What people said about CEVA, one after another", draw: "o5,5,38,22 a9,9,5,4 t17,9,21,2 t17,13,21,2 t17,17,14,2 d11,22,2,2 h15,21,10,2" },
  Numbers: { says: "Large numbers that CEVA can prove", draw: "h5,10,9,7 t4,20,11,2 a20,10,9,7 t19,20,11,2 h35,10,9,7 t34,20,11,2" },
  Timeline: { says: "What happened, year by year", draw: "t9,4,1,24 a7,5,5,5 h16,5,12,2 t16,8,24,2 a7,13,5,5 h16,13,12,2 t16,16,24,2 a7,21,5,5 h16,21,12,2 t16,24,24,2" },
  Questions: { says: "Questions that open when someone presses them", draw: "o5,4,38,7 t8,7,20,2 a37,6,3,3 o5,13,38,7 t8,16,24,2 a37,15,3,3 o5,22,38,7 t8,25,16,2 a37,24,3,3" },
  Tabs: { says: "Several texts in one place. People choose which one to read", draw: "b5,5,11,6 o18,5,11,6 o31,5,11,6 o5,11,38,17 t9,16,28,2 t9,20,24,2" },
  Table: { says: "Rows and columns, such as days, places and times", draw: "a5,5,38,6 o5,5,38,22 t5,16,38,1 t5,21,38,1 t17,5,1,22 t30,5,1,22" },
  PictureOnly: { says: "One photo or video by itself, in any shape and size", draw: "p6,4,36,22 t16,28,16,2" },
  Gallery: { says: "Many photos and videos, with captions and groups", draw: "p4,4,19,13 p25,4,19,13 p4,19,12,9 p18,19,12,9 p32,19,12,9" },
  Video: { says: "A video by itself, from the library or by its address", draw: "p4,4,40,24 b19,11,10,10" },
  Map: { says: "A Google map of a place, with the way to it", draw: "p4,4,40,24 t4,18,40,1 t16,4,1,24 a22,10,7,7" },
  Downloads: { says: "PDF documents people can open or keep", draw: "o6,4,10,12 a8,10,6,3 t20,7,22,2 t20,11,14,2 o6,18,10,12 a8,24,6,3 t20,21,22,2 t20,25,14,2" },
  Free: { says: "An empty space. Drag photos, videos and words anywhere on it", draw: "o3,3,42,26 p7,7,15,10 a30,6,7,7 h20,21,18,3 p33,16,8,5" },
  Columns: { says: "Two or three columns that hold other sections", draw: "o4,5,18,22 o26,5,18,22 t8,10,10,2 t8,14,10,2 p30,9,10,8" },
  Buttons: { says: "One or more buttons, without any words around them", draw: "b5,12,17,8 o26,12,17,8 t30,15,9,2" },
  Divider: { says: "A thin line, a star or an empty gap between sections", draw: "t5,6,38,2 h5,15,38,1 t5,24,38,2" },
  Shared: { says: "A section kept in one place and shown on many pages", draw: "o8,8,28,18 o12,4,28,18 h16,9,14,3 t16,14,18,2" },
};

/** A section that is already set up. Anything staff must write is left empty, so nothing untrue can slip in. */
export const READY = [
  { name: "Photo across the whole screen, words on top", type: "Hero", props: { layout: "over", look: { width: "edge" } }, draw: "p0,0,48,32 h6,14,22,5 t6,22,16,2 b6,26,9,3" },
  { name: "Photo or video from edge to edge", type: "PictureOnly", props: { shape: "16x9", look: { width: "edge", spacing: "none" } }, draw: "p0,5,48,22" },
  { name: "One large picture at a time, moving by itself", type: "Gallery", props: { layout: "wide", seconds: "7", look: { width: "edge" } }, draw: "p6,3,36,23 p0,6,4,17 p44,6,4,17 b20,28,8,2" },
  { name: "Wall of photos", type: "Gallery", props: { layout: "mosaic", look: { width: "full" } }, draw: "p2,2,22,17 p25,2,21,8 p25,11,10,8 p36,11,10,8 p2,20,14,10 p17,20,29,10" },
  { name: "Three cards beside each other", type: "Cards", items: 3, props: { layout: "grid" }, draw: "o3,5,13,22 p3,5,13,9 t5,17,9,2 o18,5,13,22 p18,5,13,9 t20,17,9,2 o33,5,13,22 p33,5,13,9 t35,17,9,2" },
  { name: "Words on the left, photo on the right", type: "ImageText", props: { side: "right" }, draw: "h4,8,16,4 t4,15,18,2 t4,19,18,2 t4,23,12,2 p26,6,18,20" },
  { name: "Centred words on a deep colour", type: "RichText", props: { look: { background: "dusk", align: "center", spacing: "large", textSize: "large" } }, draw: "a0,3,48,26 h12,9,24,4 t10,16,28,2 t14,20,20,2" },
  { name: "Band that asks for a gift", type: "CallToAction", props: { buttonLabel: "Donate", buttonLink: "/donate", tone: "donate", look: { background: "brand", width: "edge" } }, draw: "a0,8,48,16 h5,13,18,4 b32,12,11,7" },
];

/** Boxes whose words can be typed straight on the page: those that the block prints as words and uses for nothing else. */
export const TYPED = {
  Hero: "heading intro mainLabel otherLabel", Slides: "heading body buttonLabel otherLabel", RichText: "heading", ImageText: "heading buttonLabel",
  Quote: "quote name role", CallToAction: "heading body buttonLabel", Donate: "heading intro", Campaign: "buttonLabel", Share: "heading body", Form: "heading intro",
  Cards: "heading title body linkLabel", Entries: "heading moreLabel", Testimonials: "heading quote name role", Numbers: "heading value label source",
  Timeline: "heading when title body", Questions: "heading question answer", Tabs: "heading", Table: "heading", PictureOnly: "caption",
  Gallery: "heading intro caption about", Video: "title", Map: "heading words", Downloads: "heading title", Buttons: "label",
};

/** The settings of a section in three parts: what it says, how it is arranged, and its look. `name` is the key of a field. */
const ARRANGES = new Set(["choice", "toggle", "percent", "place"]);
const CONTENT_FIRST = new Set(["type", "form", "section", "plays"]);
export function partOf(name, field) {
  if (name === "look") return "look";
  return ARRANGES.has(field.kind) && !CONTENT_FIRST.has(name) ? "options" : "content";
}

/** Whether a setting does anything just now. `props` are the values beside it. */
export function matters(name, props) {
  if (name === "colour" && "background" in props) return props.background === "own";
  if (name === "backPicture" || name === "backShade") return props.background === "picture";
  if (name === "filmSeconds") return String(props.seconds) !== "0";
  // Slides keep this choice on each slide, and a page opening calls it its layout.
  const onTop = props.layout === "mosaic" || props.layout === "over" || props.words === "over" || ["top", "center", "bottom", "free"].includes(props.words);
  if (name === "place" || name === "shadeOn" || name === "phones") return onTop;
  if (name === "shade") return onTop && props.shadeOn !== "none";
  return true;
}

const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** The first words of a section, by which staff know it in a list. */
export function firstWords({ props }) {
  const item = props.items?.[0] ?? {};
  const found = [props.heading, props.title, props.quote, props.caption, props.body, props.section?.name, props.form?.name, item.heading, item.title, item.question, item.name, item.label, item.caption, props.look?.placed?.find((p) => p.words)?.words].map(plain).find(Boolean) ?? "";
  return found.length > 60 ? `${found.slice(0, 57).trimEnd()}…` : found;
}

/** Full starting values of a ready-made section. `block` comes from the list of blocks. */
export function readyProps(ready, block, startOf) {
  const start = structuredClone(block.initial), { look, ...rest } = ready.props;
  return { ...start, ...rest, look: { ...start.look, ...look }, ...(ready.items && { items: Array.from({ length: ready.items }, () => startOf(block.fields.items.fields)) }) };
}

/** Blocks whose name or description has every word that was typed. */
export function findBlocks(query, list) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((b) => words.every((w) => `${b.name} ${b.says ?? ""}`.toLowerCase().includes(w)));
}

/** The look of a section, in parts. Every setting of `look` must be in one of them; a test checks it. */
export const LOOK_PARTS = [
  ["Background", ["background", "colour", "backPicture", "backShade"]],
  ["Size and place", ["width", "height", "spacing"]],
  ["Words", ["align", "textSize"]],
  ["Box and movement", ["box", "enter"]],
  ["Photos and words placed by hand", ["placed"]],
  ["Who sees it, and links to it", ["hidden", "show", "anchor"]],
];
