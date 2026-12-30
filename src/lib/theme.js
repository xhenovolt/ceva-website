import { z } from "zod";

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

export const themeSchema = z.object({
  schemaVersion: z.literal(1),
  colors: z.object({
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
  }),
  headingFont: z.enum(Object.keys(FONTS)),
  bodyFont: z.enum(Object.keys(FONTS)),
  textScale: z.number().min(0.9).max(1.25),
  radius: z.number().min(0).max(2),
  spacing: z.number().min(0.75).max(1.5),
  shadow: z.enum(["none", "soft", "strong"]),
  button: z.enum(["solid", "outline", "pill"]),
  header: z.enum(["classic", "centered", "compact"]),
  footer: z.enum(["columns", "simple"]),
});

const base = {
  schemaVersion: 1,
  headingFont: "humanist",
  bodyFont: "system",
  textScale: 1,
  radius: 0.5,
  spacing: 1,
  shadow: "none",
  button: "solid",
  header: "classic",
  footer: "columns",
};

/** Colours come from the CEVA logo: blue lettering, magenta ring, yellow star, green book. */
export const PRESETS = {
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
      ...base, headingFont: "rounded", button: "pill", radius: 1, header: "centered",
      colors: {
        background: "#10202F", foreground: "#F4F1E8", surface: "#1A3044", muted: "#B4C2CF",
        border: "#35506A", primary: "#8CC4F5", onPrimary: "#10202F", donate: "#F6C324",
        onDonate: "#10202F", accent: "#F08BC0", onAccent: "#10202F",
      },
    },
  },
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

const PAIRS = [
  ["foreground", "background", "Text on the page background"],
  ["foreground", "surface", "Text on shaded sections"],
  ["muted", "background", "Secondary text on the page background"],
  ["muted", "surface", "Secondary text on shaded sections"],
  ["primary", "background", "Links on the page background"],
  ["primary", "surface", "Links on shaded sections"],
  ["onPrimary", "primary", "Text on main buttons"],
  ["onDonate", "donate", "Text on the donate button"],
  ["onPrimary", "donate", "Text on the deep gradient"],
  ["onAccent", "accent", "Text on highlights"],
];

/** Outlined buttons put their colour on the page background. */
const OUTLINE_PAIRS = [["donate", "background", "Text on the outlined donate button"]];

/** Lists colour pairs that fail WCAG AA (4.5:1). */
export function contrastWarnings(colors, button) {
  return [...PAIRS, ...(button === "outline" ? OUTLINE_PAIRS : [])].map(([fg, bg, label]) => ({ label, ratio: contrast(colors[fg], colors[bg]) }))
    .filter((p) => p.ratio < 4.5)
    .map((p) => ({ ...p, ratio: Math.floor(p.ratio * 100) / 100 }));
}

const SHADOWS = {
  none: "none",
  soft: "0 2px 12px rgb(0 0 0 / 0.08)",
  strong: "0 8px 28px rgb(0 0 0 / 0.18)",
};

/** Turns validated tokens into CSS variables. The studio passes a stronger selector, to win over the live look. */
export function themeToCss(tokens, selector = ":root") {
  const t = themeSchema.parse(tokens);
  const vars = Object.entries(t.colors).map(
    ([k, v]) => `--c-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}:${v}`,
  );
  vars.push(
    `--f-heading:${FONTS[t.headingFont]}`,
    `--f-body:${FONTS[t.bodyFont]}`,
    `--text-scale:${t.textScale}`,
    `--radius:${t.button === "pill" ? Math.max(t.radius, 0.5) : t.radius}rem`,
    `--button-radius:${t.button === "pill" ? "999px" : `${t.radius}rem`}`,
    `--space:${t.spacing}`,
    `--shadow:${SHADOWS[t.shadow]}`,
  );
  for (const [name, on] of [["primary", "on-primary"], ["donate", "on-donate"]]) {
    const outline = t.button === "outline";
    vars.push(
      `--button-${name}:var(--c-${outline ? "background" : name})`,
      `--button-${name}-text:var(--c-${outline ? name : on})`,
      `--button-${name}-line:${outline ? `var(--c-${name})` : "transparent"}`,
    );
  }
  return `${selector}{${vars.join(";")}}`;
}
