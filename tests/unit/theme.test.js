import { describe, expect, it } from "vitest";
import { contrast, contrastWarnings, PRESETS, themeSchema, themeToCss } from "@/lib/theme";

describe("theme", () => {
  it.each(Object.entries(PRESETS))("%s is valid and passes AA", (_key, preset) => {
    expect(themeSchema.safeParse(preset.tokens).success).toBe(true);
    expect(contrastWarnings(preset.tokens.colors)).toEqual([]);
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
    const labels = (button) => contrastWarnings(pale, button).map((w) => w.label);
    expect(labels("outline")).toContain("Text on the outlined donate button");
    expect(labels("solid")).not.toContain("Text on the outlined donate button");
  });
});
