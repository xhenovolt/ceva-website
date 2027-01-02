import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Facts } from "@/components/blocks/facts";
import { breadcrumbs, entryFacts, headFor, NAME, organisation, pickPicture, website } from "@/lib/sharing";

vi.mock("server-only", () => ({}));

const base = "https://example.org";
const wide = { id: "m1", alt: "People at a meeting", width: 2000, height: 1000, v: 5 };
const page = (more) => ({ title: "Advocacy", seo: { title: "", description: "" }, data: {}, ...more });

it("shares the first picture that is wide enough, cut to the right shape", () => {
  expect(pickPicture([undefined, { ...wide, width: 400 }, { id: "pdf", width: null }, wide])).toMatchObject({ file: wide, width: 1280, height: 672 });
  expect(pickPicture([{ ...wide, width: 900, height: 900 }])).toMatchObject({ width: 900, height: 473 });
  const { openGraph } = headFor({ base, path: "/a", page: page(), files: [wide] });
  expect(openGraph.images[0]).toMatchObject({ url: `${base}/media/m1?w=1280&ratio=share&v=5&format=jpg`, alt: wide.alt });
});

it("makes a card when there is no picture, with a new address for a new name", () => {
  const image = (title) => headFor({ base, path: "/a", page: page({ title }), files: [] }).openGraph.images[0].url;
  expect(image("One")).toMatch(/^https:\/\/example\.org\/share\/a\?v=[0-9a-f]{8}$/);
  expect(image("One")).not.toBe(image("Two"));
  expect(headFor({ base, path: "/", page: page({ title: "Home" }), files: [] }).openGraph).toMatchObject({ title: NAME, url: base, images: [{ alt: NAME }] });
});

it("describes news as an article and always has a description", () => {
  const head = headFor({ base, path: "/news/x", page: page({ type: "news", data: { date: "2026-05-01", summary: "Short" } }), files: [] });
  expect(head).toMatchObject({ title: "Advocacy | CEVA", description: "Short", openGraph: { type: "article", publishedTime: "2026-05-01" } });
  expect(headFor({ base, path: "/a", page: page(), files: [] }).description).toMatch(/Iganga/);
});

it("gives Google facts only from what CEVA filled in", () => {
  const facts = JSON.parse(JSON.stringify(organisation({ base, settings: {} })));
  expect(facts).toMatchObject({ "@type": "NGO", email: "info@cevacdo.org", sameAs: [] });
  expect(facts).not.toHaveProperty("telephone");
  expect(facts.address).not.toHaveProperty("streetAddress");
  const event = { type: "event", title: "Meeting", data: { starts: "2026-05-01T09:00", ends: "", place: "Iganga", summary: "s" } };
  const made = JSON.parse(JSON.stringify(entryFacts({ base, path: "/events/m", page: event, files: [] })));
  expect(made).toMatchObject({ "@type": "Event", startDate: "2026-05-01T09:00:00+03:00", location: { name: "Iganga" } });
  expect(made).not.toHaveProperty("endDate");
  expect(entryFacts({ base, path: "/roles/m", page: { type: "role", data: {} }, files: [] })).toBeNull();
  expect(breadcrumbs({ base, path: "/a/b", title: "B", parents: [{ title: "A", path: "/a" }] }).itemListElement.map((s) => s.item)).toEqual([base, `${base}/a`, `${base}/a/b`]);
});

it("gives people a card and says who they are", () => {
  const ann = { type: "team", title: "Ann", seo: { title: "", description: "" }, data: { role: "Chair", group: "board", summary: "" } };
  const head = (files) => headFor({ base, path: "/team/ann", page: ann, files });
  expect(head([wide])).toMatchObject({ description: "Ann, Chair at CEVA in Iganga, Uganda.", openGraph: { type: "profile" } });
  expect(head([wide]).openGraph.images[0].url).toMatch(/\/share\/team\/ann\?v=/);
  expect(head([wide]).openGraph.images[0].url).not.toBe(head([{ ...wide, v: 6 }]).openGraph.images[0].url);
  const { mainEntity } = entryFacts({ base, path: "/team/ann", page: ann, files: [wide] });
  expect(mainEntity).toMatchObject({ name: "Ann", jobTitle: "Chair", memberOf: { "@id": `${base}/#ceva` } });
  expect(mainEntity).not.toHaveProperty("worksFor");
});

it("never lets a title end the script early", () => {
  expect(renderToStaticMarkup(<Facts items={[{ name: "</script><b>" }, null]} />)).not.toContain("</script><b>");
});

it("credits the maker of the website, and leaves CEVA its owner and the author of its news", async () => {
  expect(website(base)).toMatchObject({ "@type": "WebSite", publisher: { "@id": `${base}/#ceva` }, creator: { name: "Xhenvolt", url: "https://xhenvolt.ug" } });
  expect(headFor({ base, path: "/news/x", page: page({ type: "news", data: { date: "2026-05-01" } }), files: [] }).authors).toEqual([{ name: NAME, url: base }]);
  expect(headFor({ base, path: "/a", page: page(), files: [] })).not.toHaveProperty("authors");
  const text = await (await import("@/app/robots.txt/route")).GET().text();
  expect(text).toMatch(/^# .*\n# .*Xhenvolt: https:\/\/xhenvolt\.ug\n\nUser-Agent: \*\nAllow: \/\nDisallow: \/admin\nDisallow: \/api\/\n\nSitemap: https?:\/\/.+\/sitemap\.xml\n$/);
});
