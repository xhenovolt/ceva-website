/** The website's menu. A link only shows while its page is live, so none can be dead. */
export const MENU = [
  { label: "About", href: "/about" },
  {
    label: "What we do", href: "/what-we-do", all: "All our work",
    items: [
      { label: "Advocacy", href: "/what-we-do/advocacy" },
      { label: "Youth and women", href: "/what-we-do/youth-and-women" },
      { label: "Vulnerable children and women", href: "/what-we-do/vulnerable-children-and-women" },
      { label: "Ending violence against women", href: "/what-we-do/ending-violence-against-women" },
      { label: "Savings and loans", href: "/what-we-do/savings-and-loans" },
      { label: "Environment and water", href: "/what-we-do/environment-and-water" },
    ],
  },
  {
    label: "Impact", href: "/success", all: "Results and stories",
    items: [{ label: "Testimonials", href: "/testimonials" }, { label: "Gallery", href: "/gallery" }],
  },
  { label: "Get involved", href: "/get-started" },
  { label: "Contact", href: "/contact" },
];

/**
 * Leaves out pages that are not live, and picks the button. Donate takes over the
 * button as soon as that page is published.
 * @param {Iterable<string>} livePaths
 */
export function buildMenu(livePaths) {
  const live = new Set(livePaths);
  const button = live.has("/donate") ? { label: "Donate", href: "/donate", tone: "donate" }
    : live.has("/get-started") ? { label: "Get involved", href: "/get-started", tone: "main" } : null;
  const links = MENU.filter((link) => live.has(link.href) && link.href !== button?.href)
    .map(({ items = [], ...link }) => ({ ...link, items: items.filter((item) => live.has(item.href)) }));
  return { links, button };
}
