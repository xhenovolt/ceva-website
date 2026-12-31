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
export const autoplay = choice("Moves by itself", { 0: "No", 7: "Every 7 seconds", 10: "Every 10 seconds" });

/** Only web, email, phone and same-site links. Returns null for anything else. */
export function safeHref(value) {
  const href = String(value ?? "").trim();
  return /^(https:\/\/[^\s/]+\.[^\s]+|mailto:[^\s@]+@[^\s@]+|tel:\+?[\d-]+|\/(?![/\\])[^\s\\]*|#[\w-]+)$/i.test(href) ? href : null;
}

/** Reads a YouTube or Vimeo address and returns a privacy-friendly player address. */
export function videoEmbed(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const youtube = host === "youtu.be" ? url.pathname.slice(1)
    : host === "youtube.com" ? url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1] : null;
  if (youtube && /^[\w-]{11}$/.test(youtube)) return `https://www.youtube-nocookie.com/embed/${youtube}`;
  const vimeo = host === "vimeo.com" && url.pathname.match(/^\/(\d+)/)?.[1];
  return vimeo ? `https://player.vimeo.com/video/${vimeo}?dnt=1` : null;
}
