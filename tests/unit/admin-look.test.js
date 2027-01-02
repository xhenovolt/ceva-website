import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { contrast } from "@/lib/theme";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { fillWeeks, WEEKS } = await import("@/lib/admin/dashboard");
const { ACCENTS, readAccent, readMode } = await import("@/lib/admin/look");

const css = readFileSync("src/app/globals.css", "utf8");
const read = (start) => Object.fromEntries([...css.slice(css.indexOf(start)).split("}")[0].matchAll(/--([adn]-[a-z-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
const colors = (start, accent) => {
  const shades = read(`[data-accent="${accent}"] {`);
  return Object.fromEntries(Object.entries(read(start)).filter(([name]) => name.startsWith("a-")).map(([name, value]) => [name.slice(2), value.startsWith("var(") ? shades[value.slice(6, -1)] : value]));
};
const MODES = [["light", '[data-mode="light"] {'], ["dark", '\n[data-mode="dark"] {']];

it.each(MODES.flatMap(([mode, start]) => Object.keys(ACCENTS).map((accent) => [mode, accent, start])))("admin colours are readable in %s with %s", (_mode, accent, start) => {
  const c = colors(start, accent);
  const pairs = [["on-brand", "brand"], ["on-brand", "brand-strong"], ["brand", "brand-soft"], ["ink", "brand-soft"], ["dim", "brand-soft"], ["panel", "bad"], ["panel", "ink"]];
  for (const text of ["ink", "dim", "brand", "bad", "warn", "good"]) for (const under of ["canvas", "panel", "soft"]) pairs.push([text, under]);
  for (const tone of ["bad", "warn", "good"]) pairs.push([tone, `${tone}-soft`], ["ink", `${tone}-soft`]);
  for (const [a, b] of pairs) expect(contrast(c[a], c[b]), `${a} on ${b}`).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.edge, c.panel), "box edges").toBeGreaterThanOrEqual(3);
  const { "a-side": side } = read(`[data-accent="${accent}"] {`);
  // The faintest words in the menu are white at 68%.
  const faint = `#${[1, 3, 5].map((i) => Math.round(255 * 0.68 + Number.parseInt(side.slice(i, i + 2), 16) * 0.32).toString(16).padStart(2, "0")).join("")}`;
  for (const words of [faint, "#ffd34d"]) expect(contrast(words, side), `${words} in the menu`).toBeGreaterThanOrEqual(4.5);
});

it("uses the same dark colours whether chosen or matched to the device", () => {
  expect(read('[data-mode="system"] {')).toEqual(read('\n[data-mode="dark"] {'));
});

it("reads only known looks, and fills quiet weeks with zero", () => {
  expect([readMode("dark"), readMode("toString"), readMode(undefined)]).toEqual(["dark", "system", "system"]);
  expect([readAccent("lake"), readAccent("toString"), readAccent(undefined)]).toEqual(["lake", "plum", "plum"]);
  const weeks = fillWeeks([{ ago: 0, count: 3 }, { ago: 11, count: 1 }], 0);
  expect(weeks.map((w) => w.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3]);
  expect(weeks).toHaveLength(WEEKS);
});
