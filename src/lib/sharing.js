import { createHash } from "node:crypto";
import { showWhen } from "./collections";
import { MAKER } from "./maker";
import { mediaUrl, RATIOS } from "./media/rules";

/** What WhatsApp, Facebook and Google are told about a page. Everything comes from what is live. */

export const NAME = "CEVA Community Development Organization";
export const ABOUT = "CEVA helps women, young people and vulnerable children in Iganga, Uganda.";
const SMALLEST = 600; // Below this, Facebook shows a thumbnail instead of a large picture.

/** The name on a card. The home page is called Home, which says nothing when shared. */
export const cardName = (path, title) => (path === "/" ? NAME : title);

/** The first picture wide enough to share, from files visitors may see. */
export function pickPicture(files) {
  return files.map((file) => {
    if (!file?.width) return null;
    const width = Math.min(1280, file.width, Math.floor(file.height * RATIOS.share));
    return width >= SMALLEST && { file, width, height: Math.round(width / RATIOS.share) };
  }).find(Boolean);
}

/**
 * The picture for a shared link: one from the page, or else a card with the page's name.
 * People always get a card, which holds their whole portrait instead of a wide strip of it.
 */
export function shareImage({ base, path, page, files }) {
  const person = page.type === "team";
  const found = !person && pickPicture(files);
  if (found) {
    const { file, width, height } = found;
    return { url: `${base}${mediaUrl(file.id, { w: 1280, ratio: "share", v: file.v })}&format=jpg`, width, height, alt: file.alt, type: "image/jpeg" };
  }
  // Apps remember a picture by its address, so a changed card needs a new address.
  const name = cardName(path, page.title);
  const v = createHash("sha256").update(person ? [name, page.data.role, files[0]?.v].join("|") : name).digest("hex").slice(0, 8);
  return { url: `${base}/share${path === "/" ? "" : path}?v=${v}`, width: 1200, height: 630, alt: name, type: "image/jpeg" };
}

/** Everything a page says about itself in its head. */
export function headFor({ base, path, page, files }) {
  const url = path === "/" ? base : `${base}${path}`;
  const title = page.seo.title || (path === "/" ? page.title : `${page.title} | CEVA`);
  const description = page.seo.description || page.data.summary || (page.type === "team" ? `${page.title}, ${page.data.role} at CEVA in Iganga, Uganda.` : ABOUT);
  const images = [shareImage({ base, path, page, files })];
  const article = page.type === "news" || page.type === "story";
  return {
    title,
    description,
    // CEVA writes the news and stories. Other pages name the maker of the website, from the main layout.
    ...(article && { authors: [{ name: NAME, url: base }] }),
    alternates: { canonical: url },
    openGraph: {
      title: page.seo.title || cardName(path, page.title), description, url, images, siteName: NAME, locale: "en_GB",
      ...(article ? { type: "article", publishedTime: page.data.date || page.publishedAt } : { type: page.type === "team" ? "profile" : "website" }),
    },
    twitter: { card: "summary_large_image", images },
  };
}

// ---------- Facts for Google ----------

const org = (base) => ({ "@id": `${base}/#ceva` });

/** Who CEVA is. Only details that staff have filled in are given. */
export function organisation({ base, settings, logo }) {
  return {
    "@type": "NGO", ...org(base), name: NAME, alternateName: "CEVA", url: base, description: ABOUT,
    logo: logo ? `${base}${mediaUrl(logo.id, { w: 640, v: logo.v })}&format=png` : `${base}/icon.png`,
    email: settings.email || "info@cevacdo.org",
    telephone: settings.phone || undefined,
    address: { "@type": "PostalAddress", streetAddress: settings.address || undefined, addressLocality: "Iganga", addressCountry: "UG" },
    sameAs: [settings.facebook, settings.youtube].filter(Boolean),
  };
}

/** The website itself: CEVA publishes it, and its maker is credited. */
export const website = (base) => ({
  "@type": "WebSite", "@id": `${base}/#website`, url: base, name: NAME, inLanguage: "en", publisher: org(base),
  creator: { "@type": "Organization", "@id": `${MAKER.url}/#organization`, ...MAKER },
});

/** The way from the home page to this one. `parents` holds the live pages in between. */
export function breadcrumbs({ base, path, title, parents }) {
  const steps = [{ title: "Home", path: "" }, ...parents, { title, path }];
  return { "@type": "BreadcrumbList", itemListElement: steps.map((step, i) => ({ "@type": "ListItem", position: i + 1, name: step.title, item: `${base}${step.path}` })) };
}

const uganda = (value) => (value?.includes("T") ? `${value}:00+03:00` : value || undefined);

/** News, stories, events and people in Google's words. Other kinds of entry have none. */
export function entryFacts({ base, path, page, files }) {
  const { type, title, data } = page;
  if (!["news", "story", "event", "team"].includes(type)) return null;
  const common = { url: `${base}${path}`, description: data.summary || undefined, image: shareImage({ base, path, page, files }).url };
  if (type === "team") {
    const photo = files[0] && `${base}${mediaUrl(files[0].id, { w: 640, ratio: "1x1", v: files[0].v })}`;
    return { "@type": "ProfilePage", url: common.url, mainEntity: { "@type": "Person", name: title, jobTitle: data.role, description: common.description, image: photo, [data.group === "board" ? "memberOf" : "worksFor"]: org(base) } };
  }
  if (type === "event") {
    return { "@type": "Event", name: title, ...common, startDate: uganda(data.starts), endDate: uganda(data.ends), location: { "@type": "Place", name: data.place, address: data.place }, organizer: org(base) };
  }
  return { "@type": type === "news" ? "NewsArticle" : "Article", headline: title, ...common, datePublished: data.date || page.publishedAt, author: org(base), publisher: org(base) };
}

/** One line under the name on a card. */
export const cardLine = ({ type, data }) => (type === "event" ? `${showWhen(data.starts)}, ${data.place}` : type === "news" ? showWhen(data.date) : type === "team" ? data.role : "Iganga, Uganda");
