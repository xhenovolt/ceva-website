import { expect, it } from "vitest";
import { buildMenu, MENU } from "@/lib/menu";
import { PAGES } from "../../prisma/content.mjs";

const hrefs = ({ links, button }) => [...links.flatMap((l) => [l.href, ...l.items.map((i) => i.href)]), button?.href].filter(Boolean);

it("only links to live pages, each once", () => {
  const live = PAGES.filter((p) => p.publish).map((p) => p.path);
  const found = hrefs(buildMenu(live));
  expect(found.filter((h) => !live.includes(h))).toEqual([]);
  expect(new Set(found).size).toBe(found.length);
  expect(found).toHaveLength(live.length - 1); // everything but the home page, which the logo opens
  expect(hrefs(buildMenu([]))).toEqual([]);
});

it("gives the button to Donate once that page is live", () => {
  const all = MENU.flatMap((l) => [l.href, ...(l.items ?? []).map((i) => i.href)]);
  expect(buildMenu(all).button.label).toBe("Get involved");
  const { button, links } = buildMenu([...all, "/donate"]);
  expect(button.label).toBe("Donate");
  expect(links.map((l) => l.label)).toContain("Get involved");
});
