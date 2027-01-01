import { z } from "zod";
import { PALETTES } from "./palettes";

const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour like #1060B0");

/** Fonts are chosen from this list so staff cannot inject CSS. */
export const FONTS = {
  system: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  humanist: 'Optima, Candara, "Noto Sans", source-sans-pro, sans-serif',
  serif: 'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif',
  geometric: 'Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif',
  slab: 'Rockwell, "Rockwell Nova", "Roboto Slab", "DejaVu Serif", "Sitka Small", serif',
  rounded: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Manjari, sans-serif',
};

export const FONT_LABELS = {
  system: "Plain", humanist: "Warm", geometric: "Modern", rounded: "Rounded", serif: "Book", slab: "Sturdy",
};

export const COLOR_LABELS = {
  background: "Page background", foreground: "Text", surface: "Shaded sections", muted: "Secondary text", border: "Lines and borders",
  primary: "Main colour", onPrimary: "Text on the main colour", donate: "Donate colour", onDonate: "Text on the donate colour",
  accent: "Highlight", onAccent: "Text on the highlight",
};

function luminance(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(color.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colours. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `part` of colour `a` mixed into colour `b`. */
function mix(a, b, part) {
  const at = (color, i) => parseInt(color.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) * part + at(b, i) * (1 - part)).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

export const isDark = (colors) => luminance(colors.background) < 0.18;

/** Works out night colours from day colours, keeping the same main, donate and highlight colours but lighter. */
export function darkFrom(colors) {
  if (isDark(colors)) return colors;
  const background = mix(colors.primary, "#0B1017", 0.08);
  const surface = mix(colors.primary, "#161D27", 0.1);
  const lighter = (color) => {
    let part = 1;
    while (part > 0 && contrast(mix(color, "#FFFFFF", part), surface) < 5.5) part -= 0.05;
    return mix(color, "#FFFFFF", Math.max(0, part));
  };
  return {
    background, foreground: "#EEF2F6", surface, muted: "#A9B6C4", border: mix(colors.primary, "#2B3542", 0.12),
    primary: lighter(colors.primary), onPrimary: background, donate: lighter(colors.donate), onDonate: background,
    accent: lighter(colors.accent), onAccent: background,
  };
}

/** Parts of the website that can leave the theme's own colours. The names of their colours are what staff read. */
export const PARTS = {
  strip: { label: "Strip above the menu", colors: { bg: "Background", text: "Text", mark: "Icons" } },
  header: { label: "Navbar", colors: { bg: "Background", text: "Text", mark: "Line under links" } },
  drop: { label: "Menus that open from the navbar", colors: { bg: "Background", text: "Text" } },
  slide: { label: "Opening carousel", colors: { bg: "Background", text: "Text" } },
  over: { label: "Words on top of pictures", colors: { bg: "Shade over the picture", text: "Text" } },
  title: { label: "Section headings", colors: { mark: "Coloured word and line" } },
  card: { label: "Cards", colors: { bg: "Background", text: "Text", mark: "Line at the top and when pointed at" } },
  main: { label: "Main buttons", colors: { bg: "Background", text: "Text" } },
  donate: { label: "Donate buttons", colors: { bg: "Background", text: "Text" } },
  form: { label: "Boxes in forms", colors: { bg: "Background", text: "Text", mark: "Outline" } },
  cookies: { label: "Cookie notice", colors: { bg: "Background", text: "Text" } },
  footer: { label: "Footer", colors: { bg: "Background", text: "Text", mark: "Icons and lines" } },
};

/** Ready styles use the theme's colours, so they change along with it and work in the dark. */
export const PART_STYLES = {
  follow: "Usual", page: "Page background", soft: "Shaded", main: "Main colour", donate: "Donate colour", accent: "Highlight", ink: "Very dark", own: "My own colours",
};
/** Headings have one colour, so only some styles make sense for them. */
export const stylesFor = (name) => (name === "title" ? ["follow", "main", "own"] : Object.keys(PART_STYLES));

const partColors = z.object({ bg: hex, text: hex, mark: hex }).partial();
const partSchema = z.object({ style: z.enum(Object.keys(PART_STYLES)), colors: partColors.optional(), dark: partColors.optional() });
const partsSchema = z.object(Object.fromEntries(Object.keys(PARTS).map((name) => [name, partSchema.optional()])));

export const MODES = { light: "Always light", dark: "Always dark", system: "Match each visitor’s device" };

const colorsSchema = z.object({
  background: hex,
  foreground: hex,
  surface: hex,
  muted: hex,
  border: hex,
  primary: hex,
  onPrimary: hex,
  donate: hex,
  onDonate: hex,
  accent: hex,
  onAccent: hex,
});

/** `colors` are the light colours and `dark` the night ones. Looks saved before there were two sets keep looking the same. */
export const themeSchema = z.object({
  schemaVersion: z.literal(1),
  mode: z.enum(Object.keys(MODES)).default("light"),
  colors: colorsSchema,
  dark: colorsSchema.optional(),
  headingFont: z.enum(Object.keys(FONTS)),
  bodyFont: z.enum(Object.keys(FONTS)),
  textScale: z.number().min(0.9).max(1.25),
  radius: z.number().min(0).max(2),
  spacing: z.number().min(0.75).max(1.5),
  titles: z.enum(["two", "line", "plain"]).default("two"),
  shadow: z.enum(["none", "soft", "strong"]),
  button: z.enum(["solid", "outline", "pill"]),
  header: z.enum(["classic", "centered", "compact"]),
  footer: z.enum(["columns", "simple"]),
  parts: partsSchema.default({}),
}).transform(({ mode, colors, dark, ...rest }) => ({ ...rest, mode, colors, dark: dark ?? darkFrom(colors) }));

const base = {
  schemaVersion: 1,
  mode: "light",
  headingFont: "humanist",
  bodyFont: "system",
  textScale: 1,
  radius: 0.5,
  spacing: 1,
  shadow: "soft",
  button: "solid",
  header: "classic",
  footer: "columns",
};

/**
 * Builds light and night colours from Tailwind palettes. The shades are chosen so that every pair passes WCAG AA.
 * @param {{ main: string, donate: string, accent: string, neutral: string }} names palette names
 */
export function fromPalettes({ main, donate, accent, neutral }) {
  const grey = PALETTES[neutral];
  const strong = (name, shades, against) => PALETTES[name][shades.find((shade) => against.every((color) => contrast(PALETTES[name][shade], color) >= 4.5)) ?? shades.at(-1)];
  const day = [grey[50], grey[100], "#FFFFFF"];
  const night = [grey[950], grey[900]];
  const highlight = { accent: PALETTES[accent][400], onAccent: grey[950] };
  return {
    colors: {
      background: "#FFFFFF", foreground: grey[900], surface: grey[100], muted: grey[600], border: grey[200],
      primary: strong(main, [600, 700, 800, 900], day), onPrimary: "#FFFFFF", donate: strong(donate, [600, 700, 800, 900], day), onDonate: "#FFFFFF", ...highlight,
    },
    dark: {
      background: grey[950], foreground: grey[100], surface: grey[900], muted: grey[400], border: grey[700],
      primary: strong(main, [400, 300, 200], night), onPrimary: grey[950], donate: strong(donate, [400, 300, 200], night), onDonate: grey[950], ...highlight,
    },
  };
}

/** A ready-made mix for each Tailwind colour: [main, donate, highlight, grey]. */
export const MIXES = [
  ["red", "orange", "amber", "stone"], ["orange", "rose", "yellow", "stone"], ["amber", "red", "lime", "taupe"], ["yellow", "orange", "sky", "stone"],
  ["lime", "orange", "yellow", "olive"], ["green", "amber", "yellow", "olive"], ["emerald", "orange", "amber", "zinc"], ["teal", "rose", "amber", "mist"],
  ["cyan", "pink", "yellow", "slate"], ["sky", "rose", "amber", "slate"], ["blue", "pink", "amber", "slate"], ["indigo", "rose", "cyan", "gray"],
  ["violet", "pink", "amber", "zinc"], ["purple", "fuchsia", "teal", "mauve"], ["fuchsia", "violet", "yellow", "mauve"], ["pink", "purple", "sky", "neutral"],
  ["rose", "indigo", "amber", "neutral"],
].map(([main, donate, accent, neutral]) => ({ main, donate, accent, neutral }));

/** Colours come from the CEVA logo: blue lettering, magenta ring, yellow star, green book. */
export const PRESETS = Object.fromEntries(Object.entries({
  ceva: {
    name: "CEVA",
    tokens: {
      ...base,
      colors: {
        background: "#FFFDF8", foreground: "#1B2430", surface: "#F3F6FA", muted: "#51606F",
        border: "#D5DDE6", primary: "#1060B0", onPrimary: "#FFFFFF", donate: "#B8136F",
        onDonate: "#FFFFFF", accent: "#F6C324", onAccent: "#1B2430",
      },
    },
  },
  field: {
    name: "Field green",
    tokens: {
      ...base, headingFont: "serif", radius: 0.125, header: "compact",
      colors: {
        background: "#FBFAF4", foreground: "#1D2A20", surface: "#EDF1E4", muted: "#53614F",
        border: "#D0D9C5", primary: "#1F6B3A", onPrimary: "#FFFFFF", donate: "#A63A12",
        onDonate: "#FFFFFF", accent: "#F2B632", onAccent: "#1D2A20",
      },
    },
  },
  evening: {
    name: "Evening",
    tokens: {
      ...base, mode: "dark", headingFont: "rounded", button: "pill", radius: 1, header: "centered",
      colors: {
        background: "#FBFCFD", foreground: "#10202F", surface: "#EAF1F7", muted: "#4A5C6D",
        border: "#CAD7E2", primary: "#1D5C93", onPrimary: "#FFFFFF", donate: "#8A5300",
        onDonate: "#FFFFFF", accent: "#F08BC0", onAccent: "#10202F",
      },
      dark: {
        background: "#10202F", foreground: "#F4F1E8", surface: "#1A3044", muted: "#B4C2CF",
        border: "#35506A", primary: "#8CC4F5", onPrimary: "#10202F", donate: "#F6C324",
        onDonate: "#10202F", accent: "#F08BC0", onAccent: "#10202F",
      },
    },
  },
}).map(([id, { name, tokens }]) => [id, { name, tokens: themeSchema.parse(tokens) }]));

const PAIRS = [
  ["foreground", "background", "Text on the page background"],
  ["foreground", "surface", "Text on shaded sections"],
  ["muted", "background", "Secondary text on the page background"],
  ["muted", "surface", "Secondary text on shaded sections"],
  ["primary", "background", "Links on the page background"],
  ["primary", "surface", "Links on shaded sections"],
  ["donate", "background", "Coloured words and outlined buttons"],
  ["donate", "surface", "Coloured words on shaded sections"],
  ["onPrimary", "primary", "Text on main buttons"],
  ["onDonate", "donate", "Text on the donate button"],
  ["onAccent", "accent", "Text on highlights"],
];

/** The deep gradient. At night full-strength colours would glare, so they are toned down. */
export const deepOf = (colors) => (isDark(colors)
  ? { from: mix(colors.primary, colors.background, 0.22), to: mix(colors.donate, colors.background, 0.22), on: colors.foreground }
  : { from: colors.primary, to: colors.donate, on: colors.onPrimary });

/** The footer and the strip above the menu: nearly black by day, a shaded section at night. */
const inkOf = (colors) => (isDark(colors)
  ? { ink: colors.surface, on: colors.foreground }
  : { ink: mix(colors.primary, "#0A1020", 0.2), on: "#FFFFFF" });

/** Lists colour pairs that fail WCAG AA (4.5:1). */
export function contrastWarnings(colors) {
  const { from, to, on } = deepOf(colors);
  const checks = PAIRS.map(([fg, bg, label]) => ({ label, ratio: contrast(colors[fg], colors[bg]) }));
  checks.push({ label: "Text on the deep gradient", ratio: Math.min(contrast(on, from), contrast(on, to)) });
  return checks
    .filter((p) => p.ratio < 4.5)
    .map((p) => ({ ...p, ratio: Math.floor(p.ratio * 100) / 100 }));
}

/** The same colours, with the hard to read ones made just darker (at night lighter) enough. Good ones stay exactly as they are. */
export function readable(colors) {
  const out = { ...colors };
  const end = isDark(colors) ? "#FFFFFF" : "#000000";
  const fix = (name, against) => {
    let part = 1;
    while (part > 0 && against.some((color) => contrast(mix(colors[name], end, part), color) < 4.5)) part = Math.max(0, part - 0.01);
    if (part < 1) out[name] = mix(colors[name], end, part);
  };
  const pages = [colors.background, colors.surface];
  for (const name of ["foreground", "muted", "primary", "donate"]) fix(name, pages);
  // Words in the filled colours also lie on the gradient, which has both.
  for (const [words, under] of [["onPrimary", ["primary", "donate"]], ["onDonate", ["donate"]], ["onAccent", ["accent"]]]) {
    const worst = (color) => Math.min(...under.map((name) => contrast(color, out[name])));
    if (worst(out[words]) < 4.5) out[words] = ["#FFFFFF", "#000000"].sort((a, b) => worst(b) - worst(a))[0];
  }
  return out;
}

/** The colours of a part when it keeps its usual look. */
function usualColors(name, colors) {
  const { background: bg, foreground: text, accent, muted } = colors;
  const deep = deepOf(colors);
  const { ink, on } = inkOf(colors);
  return {
    strip: { bg: ink, text: on, mark: accent }, header: { bg, text, mark: accent }, drop: { bg, text }, slide: { bg: deep.from, text: deep.on },
    over: { bg: ink, text: on }, title: { mark: colors.donate }, card: { bg, text, mark: colors.primary }, main: { bg: colors.primary, text: colors.onPrimary },
    donate: { bg: colors.donate, text: colors.onDonate }, form: { bg, text, mark: muted }, cookies: { bg, text }, footer: { bg: ink, text: on, mark: accent },
  }[name];
}

/** The colours a part really has, as #rrggbb. `key` is "colors" or "dark". */
export function colorsOfPart(tokens, name, key) {
  const colors = tokens[key];
  const usual = usualColors(name, colors);
  const part = tokens.parts[name];
  const style = part?.style ?? "follow";
  if (style === "follow") return usual;
  if (style === "own") return { ...usual, ...part[key] };
  if (name === "title") return { mark: colors.primary };
  const { ink, on } = inkOf(colors);
  const [bg, text] = {
    page: [colors.background, colors.foreground], soft: [colors.surface, colors.foreground], main: [colors.primary, colors.onPrimary],
    donate: [colors.donate, colors.onDonate], accent: [colors.accent, colors.onAccent], ink: [ink, on],
  }[style];
  return { bg, text, mark: contrast(colors.accent, bg) < 1.8 ? text : colors.accent };
}

/** Parts with words that are hard to read. The usual look is covered by `contrastWarnings`. */
export function partWarnings(tokens, key) {
  return Object.keys(PARTS).filter((name) => (tokens.parts[name]?.style ?? "follow") !== "follow").flatMap((name) => {
    const { bg, text, mark } = colorsOfPart(tokens, name, key);
    const { background, surface } = tokens[key];
    // A bright or dark photo shows through the shade.
    const pairs = name === "title" ? [[mark, background], [mark, surface]] : name === "over" ? [[text, mix(bg, "#FFFFFF", 0.72)], [text, mix(bg, "#000000", 0.72)]] : [[text, bg]];
    const ratio = Math.min(...pairs.map(([a, b]) => contrast(a, b)));
    return ratio < 4.5 ? [{ label: PARTS[name].label, ratio: Math.floor(ratio * 100) / 100 }] : [];
  });
}

/** CSS variables for every part. A part with its usual look points at the theme's own variables. */
function partVars(tokens, key) {
  const vars = [];
  const set = (name, value) => vars.push(`--p-${name}:${value}`);
  const changed = (name) => (tokens.parts[name]?.style ?? "follow") !== "follow";
  const usual = {
    strip: ["ink", "on-ink", "accent"], header: ["background", "foreground", "accent"], drop: ["background", "foreground"], cookies: ["background", "foreground"], slide: ["deep-from", "on-deep"], over: ["ink", "on-ink"],
    card: ["background", "foreground", "primary"], form: ["background", "foreground", "muted"], footer: ["ink", "on-ink", "accent"],
  };
  for (const [name, [bg, text, mark]] of Object.entries(usual)) {
    const own = changed(name) && colorsOfPart(tokens, name, key);
    set(`${name}-bg`, own ? own.bg : `var(--c-${bg})`);
    set(`${name}-text`, own ? own.text : `var(--c-${text})`);
    if (mark) set(`${name}-mark`, own ? own.mark : `var(--c-${mark})`);
  }
  const rainbow = "linear-gradient(90deg,var(--c-primary),var(--c-donate) 65%,var(--c-accent))";
  for (const name of ["header", "footer"]) set(`${name}-line`, changed(name) ? "linear-gradient(var(--p-" + name + "-mark),var(--p-" + name + "-mark))" : rainbow);
  if (changed("card")) set("card-top", "var(--p-card-mark)");
  set("slide-to", changed("slide") ? "var(--p-slide-bg)" : "var(--c-deep-to)");
  set("card-line", changed("card") ? "color-mix(in srgb,var(--p-card-text) 22%,var(--p-card-bg))" : "var(--c-border)");

  // The main colour is used for the name and links only where it can be read.
  const { primary } = tokens[key];
  for (const [name, use] of [["header", "brand"], ["card", "link"]]) set(`${name}-${use}`, !changed(name) || contrast(primary, colorsOfPart(tokens, name, key).bg) >= 4.5 ? "var(--c-primary)" : `var(--p-${name}-text)`);

  const title = changed("title") && colorsOfPart(tokens, "title", key).mark;
  set("title-line", title || "var(--c-donate)");
  if (title && tokens.titles === "two") vars.push(`--title-word:${title}`);

  const bar = colorsOfPart(tokens, "header", key);
  for (const [name, css] of [["main", "primary"], ["donate", "donate"]]) {
    const button = colorsOfPart(tokens, name, key);
    if (changed(name)) vars.push(`--button-${css}:${button.bg}`, `--button-${css}-text:${button.text}`, `--button-${css}-line:transparent`);
    // A button in the colour of the navbar would disappear, so there it changes places with the words.
    const lost = (tokens.button !== "outline" || changed(name)) && contrast(button.bg, bar.bg) < 1.6;
    set(`header-${name}`, lost ? "var(--p-header-text)" : `var(--button-${css})`);
    set(`header-${name}-text`, lost ? "var(--p-header-bg)" : `var(--button-${css}-text)`);
  }
  set("lift", changed("main") ? "var(--button-primary)" : "var(--c-background)");
  set("lift-text", changed("main") ? "var(--button-primary-text)" : "var(--c-primary)");
  return vars;
}

/** Cards that are pointed at, or that sit over the opening carousel. */
const LIFTED = { none: "none", soft: "0 14px 34px rgb(0 0 0 / 0.14)", strong: "0 16px 40px rgb(0 0 0 / 0.28)" };
const SHADOWS = {
  none: "none",
  soft: "0 2px 12px rgb(0 0 0 / 0.08)",
  strong: "0 8px 28px rgb(0 0 0 / 0.18)",
};

function colorVars(colors) {
  const { from, to, on } = deepOf(colors);
  const { ink, on: onInk } = inkOf(colors);
  return [
    ...Object.entries(colors).map(([k, v]) => `--c-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`),
    `--c-deep-from:${from}`, `--c-deep-to:${to}`, `--c-on-deep:${on}`, `--c-ink:${ink}`, `--c-on-ink:${onInk}`, `--scheme:${isDark(colors) ? "dark" : "light"}`,
  ];
}

/** Turns validated tokens into CSS variables. The studio passes a stronger selector, to win over the live look. */
export function themeToCss(tokens, selector = ":root") {
  const t = themeSchema.parse(tokens);
  const vars = colorVars(t.mode === "dark" ? t.dark : t.colors);
  vars.push(
    `--f-heading:${FONTS[t.headingFont]}`,
    `--f-body:${FONTS[t.bodyFont]}`,
    `--text-scale:${t.textScale}`,
    `--radius:${t.button === "pill" ? Math.max(t.radius, 0.5) : t.radius}rem`,
    `--button-radius:${t.button === "pill" ? "999px" : `${t.radius}rem`}`,
    `--space:${t.spacing}`,
    `--shadow:${SHADOWS[t.shadow]}`, `--shadow-up:${LIFTED[t.shadow]}`, `--shadow-mark:${t.shadow === "none" ? "none" : "1rem 1rem 0 var(--c-accent)"}`,
    `--title-word:${t.titles === "two" ? "var(--c-donate)" : "inherit"}`,
    `--title-line:${t.titles === "plain" ? "none" : "block"}`,
  );
  for (const [name, on] of [["primary", "on-primary"], ["donate", "on-donate"]]) {
    const outline = t.button === "outline";
    vars.push(
      `--button-${name}:var(--c-${outline ? "background" : name})`,
      `--button-${name}-text:var(--c-${outline ? name : on})`,
      `--button-${name}-line:${outline ? `var(--c-${name})` : "transparent"}`,
    );
  }
  vars.push(...partVars(t, t.mode === "dark" ? "dark" : "colors"));
  const night = t.mode === "system" ? `@media (prefers-color-scheme:dark){${selector}{${[...colorVars(t.dark), ...partVars(t, "dark")].join(";")}}}` : "";
  return `${selector}{${vars.join(";")}}${night}`;
}
