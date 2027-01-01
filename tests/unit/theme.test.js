import { describe, expect, it } from "vitest";
import { HUES, NEUTRALS, PALETTES } from "@/lib/palettes";
import { contrast, contrastWarnings, darkFrom, fromPalettes, isDark, MIXES, PARTS, partWarnings, PRESETS, readable, stylesFor, themeSchema, themeToCss } from "@/lib/theme";

describe("theme", () => {
  it.each(Object.entries(PRESETS))("%s is valid and passes AA", (_key, preset) => {
    expect(themeSchema.safeParse(preset.tokens).success).toBe(true);
    expect(contrastWarnings(preset.tokens.colors)).toEqual([]);
    expect(contrastWarnings(preset.tokens.dark)).toEqual([]);
    expect([isDark(preset.tokens.colors), isDark(preset.tokens.dark)]).toEqual([false, true]);
  });
  it("measures contrast", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 1);
  });
  it("rejects CSS injection through a colour", () => {
    const tokens = structuredClone(PRESETS.ceva.tokens);
    tokens.colors.primary = "red;}body{display:none";
    expect(() => themeToCss(tokens)).toThrow();
  });
});

describe("theme choices", () => {
  it("names every font and colour", async () => {
    const { COLOR_LABELS, FONT_LABELS, FONTS } = await import("@/lib/theme");
    expect(Object.keys(FONT_LABELS).sort()).toEqual(Object.keys(FONTS).sort());
    expect(Object.keys(COLOR_LABELS)).toEqual(Object.keys(PRESETS.ceva.tokens.colors));
  });
  it("draws outlined buttons on the page background, and checks them", () => {
    const tokens = { ...PRESETS.ceva.tokens, button: "outline" };
    expect(themeToCss(tokens)).toContain("--button-primary:var(--c-background)");
    expect(themeToCss(PRESETS.ceva.tokens)).toContain("--button-primary:var(--c-primary)");
    const pale = { ...tokens.colors, donate: "#F0A0C8" };
    expect(contrastWarnings(pale).map((w) => w.label)).toContain("Coloured words and outlined buttons");
  });
});

it("lets a theme choose its section headings, and keeps older themes working", () => {
  const { titles, ...older } = PRESETS.ceva.tokens;
  expect(titles).toBe("two");
  expect(themeToCss(older)).toContain("--title-word:var(--c-donate)");
  expect(themeToCss({ ...older, titles: "plain" })).toMatch(/--title-word:inherit;--title-line:none/);
});

describe("Tailwind palettes", () => {
  it("has all 26, each with 11 shades from light to dark", () => {
    expect([HUES.length, NEUTRALS.length]).toEqual([17, 9]);
    for (const shades of Object.values(PALETTES)) {
      expect(Object.values(shades)).toHaveLength(11);
      expect(contrast(shades[50], "#000000")).toBeGreaterThan(contrast(shades[950], "#000000"));
    }
    expect(PALETTES.red[500]).toBe("#FB2C36");
    expect(MIXES.map((m) => m.main).sort()).toEqual([...HUES].sort());
  });
  it("is readable in every possible mix, light and dark", () => {
    // Each colour is only ever compared with greys, white or its own partner, so pairing each hue with itself covers them all.
    for (const neutral of NEUTRALS) for (const hue of HUES) {
      const made = fromPalettes({ main: hue, donate: hue, accent: hue, neutral });
      for (const set of [made.colors, made.dark]) expect(contrastWarnings(set), `${hue} ${neutral}`).toEqual([]);
    }
  });
});

describe("light and dark", () => {
  const { ceva } = PRESETS;
  it("keeps older looks as they were, and gives them night colours", () => {
    const { mode, dark, ...old } = ceva.tokens;
    expect(themeSchema.parse(old)).toEqual({ ...ceva.tokens, mode: "light", dark: darkFrom(old.colors) });
    const night = { ...old, colors: PRESETS.evening.tokens.dark };
    expect(themeToCss(night)).toContain("--c-background:#10202F");
    expect([mode, isDark(dark)]).toEqual(["light", true]);
  });
  it("follows the visitor's device only when asked to", () => {
    const css = (mode) => themeToCss({ ...ceva.tokens, mode });
    expect(css("light")).not.toContain("@media");
    expect(css("dark")).not.toContain("@media");
    expect(css("dark")).toContain("--scheme:dark");
    expect(css("system")).toMatch(/^:root\{--c-background:#FFFDF8.*@media \(prefers-color-scheme:dark\)\{:root\{--c-background:#/);
    expect(() => themeToCss({ ...ceva.tokens, dark: { ...ceva.tokens.dark, primary: "red;}" } })).toThrow();
  });
});

describe("colours for one part", () => {
  const { ceva } = PRESETS;
  const withPart = (name, part, more = {}) => themeSchema.parse({ ...ceva.tokens, ...more, parts: { [name]: part } });
  const value = (css, name) => css.match(new RegExp(`--${name}:([^;}]+)`))?.[1];

  it("keeps older looks the same, pointing every part at the theme", () => {
    const { parts, ...older } = ceva.tokens;
    expect(parts).toEqual({});
    const css = themeToCss(older);
    expect([value(css, "p-header-bg"), value(css, "p-card-bg"), value(css, "p-footer-bg")]).toEqual(["var(--c-background)", "var(--c-background)", "var(--c-ink)"]);
  });
  it("is readable in every ready style, light and dark, in every built-in look", () => {
    for (const { tokens } of Object.values(PRESETS)) for (const name of Object.keys(PARTS)) for (const style of stylesFor(name)) {
      const next = { ...tokens, parts: { [name]: { style } } };
      // The shade over a photo lets the photo through, so bright colours there may get a warning.
      if (name !== "over") for (const key of ["colors", "dark"]) expect(partWarnings(next, key), `${name} ${style} ${key}`).toEqual([]);
    }
  });
  it("gives the navbar its own colours by day and by night", () => {
    const css = themeToCss(withPart("header", { style: "own", colors: { bg: "#102030", text: "#FFFFFF", mark: "#FFCC00" }, dark: { bg: "#000000" } }, { mode: "system" }));
    const [day, night] = css.split("@media");
    expect([value(day, "p-header-bg"), value(day, "p-header-mark"), value(night, "p-header-bg")]).toEqual(["#102030", "#FFCC00", "#000000"]);
    expect(value(night, "p-header-text")).toBe(ceva.tokens.dark.foreground);
  });
  it("never lets a navbar button disappear into the navbar", () => {
    const css = themeToCss(withPart("header", { style: "main" }));
    expect([value(css, "p-header-main"), value(css, "p-header-main-text"), value(css, "p-header-brand")]).toEqual(["var(--p-header-text)", "var(--p-header-bg)", "var(--p-header-text)"]);
    expect(value(themeToCss(ceva.tokens), "p-header-main")).toBe("var(--button-primary)");
  });
  it("warns about words that are hard to read, and refuses anything that is not a colour", () => {
    expect(partWarnings(withPart("card", { style: "own", colors: { bg: "#FFFFFF", text: "#DDDDDD" } }), "colors").map((w) => w.label)).toEqual(["Cards"]);
    expect(partWarnings(withPart("over", { style: "own", colors: { bg: "#FF4500", text: "#FFFFFF" } }), "colors")).toHaveLength(1);
    expect(() => themeToCss({ ...ceva.tokens, parts: { header: { style: "own", colors: { bg: "red;}body{display:none" } } } })).toThrow();
  });
});

it("makes hard to read colours readable and leaves good ones alone", () => {
  const good = PRESETS.ceva.tokens.colors;
  expect(readable(good)).toEqual(good);
  const bright = { ...good, background: "#FFFFFF", surface: "#F5F5F4", primary: "#FF4400", donate: "#C70036", accent: "#FDC700", onAccent: "#FFFFFF" };
  const fixed = readable(bright);
  expect([contrastWarnings(bright).length > 0, contrastWarnings(fixed)]).toEqual([true, []]);
  expect([fixed.donate, fixed.background, fixed.accent]).toEqual(["#C70036", "#FFFFFF", "#FDC700"]);
  for (const key of ["yellow", "lime", "pink"]) for (const shade of [200, 500]) expect(contrastWarnings(readable({ ...bright, primary: PALETTES[key][shade], donate: PALETTES[key][shade] }))).toEqual([]);
  expect(contrastWarnings(readable({ ...darkFrom(good), primary: "#7A1F00", muted: "#444444" }))).toEqual([]);
});
