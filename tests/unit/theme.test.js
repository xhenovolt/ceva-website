import { describe, expect, it } from "vitest";
import { HUES, NEUTRALS, PALETTES } from "@/lib/palettes";
import { contrast, contrastWarnings, darkFrom, fromPalettes, isDark, MIXES, PRESETS, themeSchema, themeToCss } from "@/lib/theme";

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
