import { choice, image, link, longText, richText, text, when } from "./blocks/fields";

/**
 * Every kind of entry staff can write. The key is stored in the database, so never
 * rename one. The editor, the server checks and the public page all come from `fields`.
 * `base` is where entries have their own page; without it they only show in lists.
 * `sorted` lets staff choose the order. `card` says what a list shows and sorts by.
 * No server code here.
 */
export const COLLECTIONS = {
  news: {
    label: "News", add: "news item", base: "/news",
    fields: {
      date: when("Date", { required: true }),
      summary: longText("Summary", { max: 300, required: true, help: "One or two sentences, shown in lists." }),
      picture: image("Picture"),
      body: richText("Text", { required: true }),
    },
    card: (d) => ({ meta: [showWhen(d.date)], from: d.date }),
  },
  event: {
    label: "Events", add: "event", base: "/events",
    fields: {
      starts: when("Starts", { time: true, required: true, help: "Uganda time" }),
      ends: when("Ends", { time: true, help: "Optional. Uganda time" }),
      place: text("Place", { required: true, max: 160 }),
      summary: longText("Summary", { max: 300, required: true, help: "One or two sentences, shown in lists." }),
      picture: image("Picture"),
      body: richText("Details", { required: true }),
      linkLabel: text("Button", { max: 40, help: "Optional. For example: Register" }),
      link: link("Button link", { help: "For example /contact or https://…" }),
    },
    check: (d) => (d.ends && d.ends <= d.starts ? "The end must be after the start." : null),
    card: (d) => ({ meta: [showWhen(d.starts), d.place], from: d.starts, until: d.ends || d.starts }),
  },
  story: {
    label: "Stories", add: "story", base: "/stories",
    fields: {
      person: text("Whose story it is", { required: true, max: 80, help: "For a child, use a first name only, or a changed name." }),
      summary: longText("Summary", { max: 300, required: true, help: "One or two sentences, shown in lists." }),
      picture: image("Picture", { help: "Never show a child’s picture together with their full name, school or home." }),
      body: richText("Story", { required: true }),
      agreed: choice("Did the person agree to publish this?", { no: "Not yet", yes: "Yes, and CEVA has it on file" }, {
        help: "For a child, a parent or guardian must agree.", must: { value: "yes", message: "The person must agree first, and CEVA must have that on file." },
      }),
    },
    card: (d, publishedAt) => ({ meta: [d.person], from: publishedAt }),
  },
  role: {
    label: "Volunteer roles and jobs", add: "role", base: "/roles",
    fields: {
      kind: choice("Kind", { volunteer: "Volunteer", paid: "Paid" }),
      place: text("Place", { required: true, max: 160 }),
      closes: when("Last day to apply", { help: "Optional. Afterwards it leaves the lists by itself." }),
      summary: longText("Summary", { max: 300, required: true, help: "One or two sentences, shown in lists." }),
      body: richText("Details", { required: true }),
      linkLabel: text("Button", { max: 40, help: "For example: Apply" }),
      link: link("Button link", { help: "For example /contact or mailto:info@cevacdo.org" }),
    },
    card: (d) => ({ meta: [d.kind === "paid" ? "Paid" : "Volunteer", d.place, d.closes && `Apply by ${showWhen(d.closes)}`], until: d.closes && `${d.closes}T23:59` }),
  },
  team: {
    label: "Team and board", add: "person", base: null, sorted: true, nameLabel: "Name",
    fields: {
      role: text("Role", { required: true, max: 100 }),
      group: choice("Part of", { team: "Team", board: "Board" }),
      picture: image("Picture"),
      summary: longText("About them", { max: 600 }),
    },
    card: (d) => ({ meta: [d.role], group: d.group }),
  },
};

export const isCollection = (type) => Object.hasOwn(COLLECTIONS, type ?? "");
export const entryPath = (type, slug) => (COLLECTIONS[type].base ? `${COLLECTIONS[type].base}/${slug}` : null);

/** Reads /news/a-title as an entry's address. Returns null for anything else. */
export function readEntryPath(path) {
  const [, base, slug] = path.match(/^(\/[a-z]+)\/([a-z0-9-]+)$/) ?? [];
  const type = base && Object.keys(COLLECTIONS).find((key) => COLLECTIONS[key].base === base);
  return type ? { type, slug } : null;
}

export function slugify(title) {
  const slug = title.normalize("NFKD").replace(/[\u0300-\u036f’']/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
  return slug || "entry";
}

const DAY = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** Dates are kept as Uganda's own clock shows them, so they never shift with the reader's time zone. */
export function showWhen(value) {
  if (!value) return "";
  const [day, time] = value.split("T");
  return DAY.format(new Date(`${day}T00:00:00Z`)) + (time ? `, ${time}` : "");
}

/** What a list needs to know about a published entry. */
export function toCard(type, { slug, title, data, order, publishedAt }) {
  const { meta, ...facts } = COLLECTIONS[type].card(data, publishedAt);
  return { title, href: entryPath(type, slug), summary: data.summary, picture: data.picture ?? null, meta: meta.filter(Boolean), order, ...facts };
}

const by = (key, direction = 1) => (a, b) => direction * String(a[key] ?? "").localeCompare(String(b[key] ?? ""));
/** Roles without a last day come after those that close soon. */
const closing = (a, b) => (a.until || "9").localeCompare(b.until || "9");

/**
 * The entries one list block shows.
 * @param {{ now: string, lists: Record<string, object[]> } | undefined} entries every live entry by type, and Uganda's time
 */
export function pickEntries({ type, which, people, order, limit }, entries, media) {
  const now = entries?.now ?? "";
  let cards = [...(entries?.lists[type] ?? [])];
  if (type === "event" && which !== "all") cards = cards.filter((c) => (which === "past" ? c.until < now : c.until >= now));
  if (type === "role") cards = cards.filter((c) => !c.until || c.until >= now);
  if (type === "team" && people !== "all") cards = cards.filter((c) => c.group === people);
  if (order === "title") cards.sort(by("title"));
  else {
    if (type === "team") cards.sort((a, b) => a.order - b.order);
    else if (type === "role") cards.sort(closing);
    else cards.sort(by("from", type === "event" && which === "coming" ? 1 : -1));
    if (order === "reverse") cards.reverse();
  }
  return cards.slice(0, Number(limit)).map((card) => ({ ...card, picture: (card.picture && media.get(card.picture.id)) ?? null }));
}
