import { z } from "zod";
import { safeHref } from "./blocks/fields";

const label = z.string({ error: "Every link needs a name." }).trim().min(1, "Every link and list needs a name.").max(40, "Keep names in the menu under 40 characters.");
const link = z.object({
  label, page: z.string().max(60).default(""), href: z.string().trim().max(500).default(""),
}).superRefine((item, ctx) => {
  if (item.page) return;
  if (!item.href) ctx.addIssue({ code: "custom", message: `Choose where “${item.label}” leads.` });
  else if (!safeHref(item.href)) ctx.addIssue({ code: "custom", message: `The address for “${item.label}” does not look right. Start it with https:// or /` });
}).transform((item) => (item.page ? { ...item, href: "" } : item));
const list = (max) => z.object({ label, items: z.array(link).min(1, "Add at least one link to every list, or remove the list.").max(max, `A list can hold up to ${max} links.`) });

/** Each entry is a link, or a named list of links. A link leads to a page by its id, so moving the page never breaks it. */
export const menuSchemas = {
  header: z.object({
    items: z.array(z.union([list(12), link], { error: (issue) => firstMessage(issue) })).max(7, "Keep the main menu to 7 entries, so it fits on one line."),
    button: link.nullable(),
    donateFirst: z.boolean(),
  }),
  footer: z.object({ items: z.array(list(12)).max(4, "The footer has room for 4 columns.") }),
};

/** A union reports every branch. Show the problem from the branch the entry was meant for. */
function firstMessage(issue) {
  const branch = issue.errors?.[Array.isArray(issue.input?.items) ? 0 : 1];
  return branch?.[0]?.message ?? "One of the entries is not complete.";
}

const to = (name, href) => ({ label: name, page: "", href });
const WORK = [
  to("Advocacy", "/what-we-do/advocacy"),
  to("Youth and women", "/what-we-do/youth-and-women"),
  to("Vulnerable children and women", "/what-we-do/vulnerable-children-and-women"),
  to("Ending violence against women", "/what-we-do/ending-violence-against-women"),
  to("Savings and loans", "/what-we-do/savings-and-loans"),
  to("Environment and water", "/what-we-do/environment-and-water"),
];

/** Used until someone publishes a menu of their own. */
export const DEFAULT_MENUS = {
  header: {
    items: [
      to("About", "/about"),
      { label: "What we do", items: [to("All our work", "/what-we-do"), ...WORK] },
      { label: "Impact", items: [to("Results and stories", "/success"), to("News", "/news"), to("Events", "/events"), to("Testimonials", "/testimonials"), to("Partners", "/partners"), to("Gallery", "/gallery")] },
      to("Get involved", "/get-started"),
      to("Contact", "/contact"),
    ],
    button: to("Get involved", "/get-started"),
    donateFirst: true,
  },
  footer: {
    items: [
      { label: "Explore", items: [to("About", "/about"), to("What we do", "/what-we-do"), to("Results and stories", "/success"), to("Partners", "/partners"), to("Contact", "/contact"), to("Get involved", "/get-started")] },
      { label: "Our work", items: WORK },
      { label: "Your safety", items: [to("Child safeguarding", "/child-safeguarding"), to("Privacy", "/privacy")] },
    ],
  },
};

/** Ties addresses typed by hand, or from the starting menu, to the page that has them. */
export function linkToPages(menu, pages) {
  const ids = new Map(pages.map((page) => [page.path, page.id]));
  const tie = (item) => {
    if (!item) return item;
    if (item.items) return { ...item, items: item.items.map(tie) };
    return !item.page && ids.has(item.href) ? { ...item, page: ids.get(item.href), href: "" } : item;
  };
  return { ...menu, items: menu.items.map(tie), ...("button" in menu && { button: tie(menu.button) }) };
}

/**
 * What visitors see. Links to pages that are not live are left out, and so are empty lists.
 * @param {{ header: object, footer: object }} menus
 * @param {{ id: string, path: string }[]} livePages
 * @param {{ from: string, to: string }[]} [redirects] so an old address still finds its page
 */
export function resolveMenus({ header, footer }, livePages, redirects = []) {
  const byId = new Map(livePages.map((page) => [page.id, page.path]));
  const live = new Set(byId.values());
  const moved = new Map(redirects.map((r) => [r.from, r.to]));
  const address = ({ page, href }) => {
    if (page) return byId.get(page) ?? null;
    if (!href.startsWith("/") || href.startsWith("/media/")) return safeHref(href);
    const [, path, rest] = href.match(/^([^?#]*)(.*)$/);
    const found = live.has(path) ? path : moved.get(path);
    if (live.has(found)) return found + rest;
    return found?.startsWith("https://") ? safeHref(found) : null;
  };
  const show = (items) => items.map((item) => (item.items ? { label: item.label, items: show(item.items) } : { label: item.label, href: address(item) }))
    .filter((item) => (item.items ? item.items.length : item.href));

  const chosen = header.button && address(header.button);
  const button = header.donateFirst && live.has("/donate") ? { label: "Donate", href: "/donate", tone: "donate" }
    : chosen ? { label: header.button.label, href: chosen, tone: chosen === "/donate" ? "donate" : "main" } : null;
  return { links: show(header.items).filter((item) => item.items || item.href !== button?.href), button, footer: show(footer.items) };
}
