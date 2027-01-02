import { choice, file, image, link, list, longText, placed, richText, safeHref, shotFields, text, video, when } from "./blocks/fields";

const summary = longText("Summary", { max: 300, required: true, help: "One or two sentences, shown in lists." });
const topics = text("Topics", { max: 200, help: "Optional. Separate them with commas, for example: Education, Water. A list on a page can show only one topic." });
const agreed = (who, help) => choice(`Did ${who} agree to publish this?`, { no: "Not yet", yes: "Yes, and CEVA has it on file" }, {
  help, must: { value: "yes", message: `${who[0].toUpperCase()}${who.slice(1)} must agree first, and CEVA must have that on file.` },
});

const picture = (o) => ({
  picture: image("Main photo", o),
  video: video("Main video, instead of the photo"),
  videoUrl: link("Or a video address (YouTube, TikTok, Facebook, Vimeo or MP4)", { video: true }),
});
const shots = (label, o) => list(label, shotFields("Photo"), o);
/** Photos and videos that an entry shows beside its main one. */
const more = {
  mainAs: choice("Size of the main photo or video", { normal: "As wide as the text", edge: "Across the whole screen" }),
  gallery: shots("More photos and videos", { max: 100 }),
  galleryAs: choice("Show them as", { grid: "A grid", carousel: "A carousel", wide: "A carousel, one large at a time", mosaic: "A mosaic, some larger" }),
  galleryAt: choice("Where they go", { after: "Under the text", before: "Above the text" }),
  placed,
};

export const PEOPLE = { team: "Team", board: "Board" };
export const STAGES = { running: "Running now", planned: "Planned", finished: "Finished" };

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
      summary,
      ...picture(),
      body: richText("Text", { required: true }),
      ...more,
      topics,
    },
    card: (d) => ({ meta: [showWhen(d.date)], from: d.date }),
  },
  event: {
    label: "Events", add: "event", base: "/events",
    fields: {
      starts: when("Starts", { time: true, required: true, help: "Uganda time" }),
      ends: when("Ends", { time: true, help: "Optional. Uganda time" }),
      place: text("Place", { required: true, max: 160 }),
      summary,
      ...picture(),
      body: richText("Details", { required: true }),
      ...more,
      linkLabel: text("Button", { max: 40, help: "Optional. For example: Register" }),
      link: link("Button link", { help: "For example /contact or https://…" }),
      topics,
    },
    check: (d) => (d.ends && d.ends <= d.starts ? "The end must be after the start." : null),
    card: (d) => ({ meta: [showWhen(d.starts), d.place], from: d.starts, until: d.ends || d.starts }),
  },
  story: {
    label: "Stories", add: "story", base: "/stories",
    fields: {
      person: text("Whose story it is", { required: true, max: 80, help: "For a child, use a first name only, or a changed name." }),
      summary,
      ...picture({ help: "Never show a child’s picture together with their full name, school or home." }),
      body: richText("Story", { required: true }),
      ...more,
      agreed: agreed("the person", "For a child, a parent or guardian must agree."),
      topics,
    },
    card: (d, publishedAt) => ({ meta: [d.person], from: publishedAt }),
  },
  role: {
    label: "Volunteer roles and jobs", add: "role", base: "/roles",
    fields: {
      kind: choice("Kind", { volunteer: "Volunteer", paid: "Paid" }),
      place: text("Place", { required: true, max: 160 }),
      closes: when("Last day to apply", { help: "Optional. Afterwards it leaves the lists by itself." }),
      summary,
      body: richText("Details", { required: true }),
      ...more,
      linkLabel: text("Button", { max: 40, help: "For example: Apply" }),
      link: link("Button link", { help: "For example /contact or mailto:info@cevacdo.org" }),
    },
    card: (d) => ({ meta: [d.kind === "paid" ? "Paid" : "Volunteer", d.place, d.closes && `Apply by ${showWhen(d.closes)}`], until: d.closes && `${d.closes}T23:59` }),
  },
  team: {
    label: "Team and board", add: "person", base: "/team", sorted: true, nameLabel: "Name",
    fields: {
      role: text("Role", { required: true, max: 100 }),
      group: choice("Part of", PEOPLE),
      picture: image("Picture"),
      summary: longText("About them", { max: 600 }),
    },
    card: (d) => ({ meta: [d.role], group: d.group }),
  },
  project: {
    label: "Projects and campaigns", add: "project", base: "/projects",
    fields: {
      kind: choice("Kind", { project: "Project", campaign: "Campaign" }),
      stage: choice("Stage", STAGES),
      place: text("Place", { max: 160 }),
      starts: when("Started or starts", { required: true }),
      ends: when("Ended or ends", { help: "Optional" }),
      summary,
      ...picture(),
      body: richText("Details", { required: true, help: "Give only results that CEVA can prove." }),
      ...more,
      linkLabel: text("Button", { max: 40, help: "Optional. For example: Get involved" }),
      link: link("Button link", { help: "For example /get-started or https://…" }),
      topics,
    },
    check: (d) => (d.ends && d.ends < d.starts ? "The end must not be before the start." : null),
    card: (d) => ({ meta: [STAGES[d.stage], d.place], from: d.starts }),
  },
  album: {
    label: "Photo albums", add: "album", base: "/albums",
    fields: {
      date: when("Date", { required: true }),
      summary,
      pictures: shots("Photos and videos", { required: true, max: 60 }),
      placed,
      topics,
    },
    card: (d) => ({ meta: [showWhen(d.date), counted(d.pictures)], from: d.date, picture: d.pictures.find((item) => item.picture)?.picture }),
  },
  video: {
    label: "Videos", add: "video", base: null,
    fields: {
      video: video("Video"),
      url: link("Or a video address (YouTube, TikTok, Facebook, Vimeo or MP4)", { required: true, orVideo: true, video: true }),
      date: when("Date", { required: true }),
      summary: longText("About the video", { max: 300 }),
      picture: image("Picture shown first", { help: "Optional. The video itself loads only when someone presses play." }),
      topics,
    },
    card: (d) => ({ meta: [showWhen(d.date)], from: d.date, url: d.url, video: d.video }),
  },
  partner: {
    label: "Partners", add: "partner", base: null, sorted: true, nameLabel: "Name",
    fields: {
      picture: image("Logo"),
      summary: longText("What you do together", { max: 300 }),
      link: link("Their website", { help: "Optional. Start it with https://" }),
      agreed: agreed("the partner", "Ask before showing their name and logo."),
    },
    card: (d) => ({ meta: [], href: safeHref(d.link) }),
  },
  testimonial: {
    label: "Testimonials", add: "testimonial", base: null, nameLabel: "Name",
    fields: {
      quote: longText("Their own words", { required: true, max: 700 }),
      role: text("About them", { max: 120, help: "Optional. For example: Member of a savings group" }),
      picture: image("Picture"),
      agreed: agreed("the person", "For a child, a parent or guardian must agree. Never give a child’s full name."),
      topics,
    },
    card: (d, publishedAt) => ({ meta: [d.role], from: publishedAt, quote: d.quote }),
  },
  number: {
    label: "Impact numbers", add: "number", base: null, sorted: true, nameLabel: "What it counts",
    fields: {
      value: text("Number", { required: true, max: 20, help: "For example: 73 or 200+" }),
      source: text("Where it comes from", { required: true, max: 200, help: "Only staff see this. For example: Savings group register, 2026" }),
      topics,
    },
    card: (d) => ({ meta: [], value: d.value }),
  },
  question: {
    label: "Questions and answers", add: "question", base: null, sorted: true, nameLabel: "Question",
    fields: { answer: longText("Answer", { required: true, max: 2000 }), topics },
    card: (d) => ({ meta: [], answer: d.answer }),
  },
  document: {
    label: "Documents and reports", add: "document", base: null,
    fields: { document: file("PDF", { required: true }), date: when("Date", { required: true }), topics },
    card: (d) => ({ meta: [showWhen(d.date)], from: d.date, document: d.document }),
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
  return { title, href: entryPath(type, slug), summary: data.summary, picture: data.picture ?? null, meta: meta.filter(Boolean), topics: readTopics(data.topics), order, ...facts };
}

export const readTopics = (words) => (words ?? "").split(",").map((topic) => topic.trim()).filter(Boolean);

/** Files that an entry, or its card, shows. */
export const filesOf = ({ picture, document, video: film, pictures = [], gallery = [], placed: free = [] }) =>
  [picture, document, film, ...[...pictures, ...gallery, ...free].flatMap((item) => [item.picture, item.video])].filter(Boolean);

function counted(items) {
  const films = items.filter((item) => item.video || item.videoUrl).length, photos = items.length - films;
  const say = (n, one, many) => n > 0 && (n === 1 ? `1 ${one}` : `${n} ${many}`);
  return [say(photos, "picture", "pictures"), say(films, "video", "videos")].filter(Boolean).join(", ");
}

const by = (key, direction = 1) => (a, b) => direction * String(a[key] ?? "").localeCompare(String(b[key] ?? ""));
/** Roles without a last day come after those that close soon. */
const closing = (a, b) => (a.until || "9").localeCompare(b.until || "9");

/**
 * The entries one list block shows.
 * @param {{ now: string, lists: Record<string, object[]> } | undefined} entries every live entry by type, and Uganda's time
 */
export function pickEntries({ type, topic, which, people, order, limit }, entries, media) {
  const now = entries?.now ?? "";
  let cards = [...(entries?.lists[type] ?? [])];
  if (type === "event" && which !== "all") cards = cards.filter((c) => (which === "past" ? c.until < now : c.until >= now));
  if (type === "role") cards = cards.filter((c) => !c.until || c.until >= now);
  const wanted = topic?.trim().toLowerCase();
  if (wanted) cards = cards.filter((c) => c.topics.some((t) => t.toLowerCase() === wanted));
  if (type === "team" && people !== "all") cards = cards.filter((c) => c.group === people);
  if (order === "title") cards.sort(by("title"));
  else {
    if (COLLECTIONS[type].sorted) cards.sort((a, b) => a.order - b.order);
    else if (type === "role") cards.sort(closing);
    else cards.sort(by("from", type === "event" && which === "coming" ? 1 : -1));
    if (order === "reverse") cards.reverse();
  }
  const find = (ref) => (ref && media.get(ref.id)) ?? null;
  return cards.slice(0, Number(limit)).map((card) => ({ ...card, picture: find(card.picture), document: find(card.document), video: find(card.video) }));
}
