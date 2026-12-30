import { expect, it } from "vitest";
import { DEFAULT_MENUS, linkToPages, menuSchemas, resolveMenus } from "@/lib/menu";
import { PAGES } from "../../prisma/content.mjs";

const all = PAGES.map(({ path }) => ({ id: `id${path}`, path }));
const live = all.filter(({ path }) => PAGES.find((p) => p.path === path).publish);
const hrefs = (items) => items.flatMap((item) => item.items?.map((i) => i.href) ?? [item.href]);
const header = (items, more) => ({ items, button: null, donateFirst: false, ...more });
const error = (location, menu) => menuSchemas[location].safeParse(menu).error?.issues[0].message;

it("starts with every live page, and nothing else", () => {
  const { links, button, footer } = resolveMenus(DEFAULT_MENUS, live);
  const found = [...hrefs(links), button.href];
  expect(new Set(found).size).toBe(found.length);
  expect(found.sort()).toEqual(live.map((p) => p.path).filter((p) => p !== "/").sort());
  expect(hrefs(footer).filter((href) => !live.some((p) => p.path === href))).toEqual([]);
  expect(resolveMenus(DEFAULT_MENUS, [])).toEqual({ links: [], button: null, footer: [] });
});

it("gives the button to Donate once that page is live, unless switched off", () => {
  const { button, links } = resolveMenus(DEFAULT_MENUS, all);
  expect(button).toMatchObject({ href: "/donate", tone: "donate" });
  expect(links.map((l) => l.label)).toContain("Get involved");
  expect(resolveMenus({ ...DEFAULT_MENUS, header: { ...DEFAULT_MENUS.header, donateFirst: false } }, all).button.label).toBe("Get involved");
});

it("follows pages that move, by id and by old address", () => {
  const tied = linkToPages(DEFAULT_MENUS.header, all);
  expect(tied.items[0]).toMatchObject({ page: "id/about", href: "" });
  expect(tied.button.page).toBe("id/get-started");
  const moved = [{ id: "id/about", path: "/who-we-are" }];
  expect(hrefs(resolveMenus({ header: tied, footer: { items: [] } }, moved).links)).toEqual(["/who-we-are"]);
  expect(hrefs(resolveMenus(DEFAULT_MENUS, moved, [{ from: "/about", to: "/who-we-are" }]).links)).toEqual(["/who-we-are"]);
});

it("allows other websites and page sections, but no unsafe or dead addresses", () => {
  const show = (href) => hrefs(resolveMenus({ header: header([{ label: "x", page: "", href }]), footer: { items: [] } }, live).links);
  expect(show("https://example.org/a")).toEqual(["https://example.org/a"]);
  expect(show("/about#board")).toEqual(["/about#board"]);
  for (const href of ["javascript:alert(1)", "//evil.example", "/nothing-here", "/admin"]) expect(show(href)).toEqual([]);
});

it("explains what is missing", () => {
  expect(menuSchemas.header.safeParse(DEFAULT_MENUS.header).success).toBe(true);
  expect(menuSchemas.footer.safeParse(DEFAULT_MENUS.footer).success).toBe(true);
  expect(error("header", header([{ label: "Blog", page: "", href: "" }]))).toMatch(/Choose where “Blog” leads/);
  expect(error("header", header([{ label: " ", page: "a", href: "" }]))).toMatch(/needs a name/);
  expect(error("header", header([{ label: "Evil", page: "", href: "javascript:alert(1)" }]))).toMatch(/does not look right/);
  expect(error("header", header([{ label: "Empty", items: [] }]))).toMatch(/at least one link/);
  expect(error("header", header([{ label: "Work", items: [{ label: "Blog", page: "", href: "" }] }]))).toMatch(/Choose where “Blog” leads/);
  expect(error("footer", { items: [{ label: "", items: [] }] })).toMatch(/needs a name/);
});
