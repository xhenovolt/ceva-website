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
