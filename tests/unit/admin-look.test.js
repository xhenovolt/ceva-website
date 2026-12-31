import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { contrast } from "@/lib/theme";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { fillWeeks, WEEKS } = await import("@/lib/admin/dashboard");
const { readMode } = await import("@/lib/admin/look");

const css = readFileSync("src/app/globals.css", "utf8");
const colors = (start) => Object.fromEntries([...css.slice(css.indexOf(start)).split("}")[0].matchAll(/--a-([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));

it.each([["light", '[data-mode="light"] {'], ["dark", '\n[data-mode="dark"] {']])("admin colours are readable in %s", (_name, start) => {
  const c = colors(start);
  const pairs = [["on-brand", "brand"], ["on-brand", "brand-strong"], ["brand", "brand-soft"], ["ink", "brand-soft"], ["panel", "bad"], ["panel", "ink"]];
  for (const text of ["ink", "dim", "brand", "bad", "warn", "good"]) for (const under of ["canvas", "panel", "soft"]) pairs.push([text, under]);
  for (const tone of ["bad", "warn", "good"]) pairs.push([tone, `${tone}-soft`], ["ink", `${tone}-soft`]);
  for (const [a, b] of pairs) expect(contrast(c[a], c[b]), `${a} on ${b}`).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.edge, c.panel), "box edges").toBeGreaterThanOrEqual(3);
});

it("uses the same dark colours whether chosen or matched to the device", () => {
  expect(colors('[data-mode="system"] {')).toEqual(colors('\n[data-mode="dark"] {'));
});

it("reads only known looks, and fills quiet weeks with zero", () => {
  expect([readMode("dark"), readMode("toString"), readMode(undefined)]).toEqual(["dark", "system", "system"]);
  const weeks = fillWeeks([{ ago: 0, count: 3 }, { ago: 11, count: 1 }], 0);
  expect(weeks.map((w) => w.count)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3]);
  expect(weeks).toHaveLength(WEEKS);
});
