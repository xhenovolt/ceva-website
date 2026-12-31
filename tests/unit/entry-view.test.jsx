import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Blocks } from "@/components/blocks/render";
import { EntryView } from "@/components/blocks/entry-view";
import { COLLECTIONS, filesOf, toCard } from "@/lib/collections";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { parseEntry } = await import("@/lib/entries");
const { parsePage, valueProblems } = await import("@/lib/blocks/data");

const pic = { id: "p1", alt: "A tree", filename: "a.webp", mimeType: "image/webp", consent: "NOT_NEEDED", width: 800, height: 600 };
const pdf = { id: "d1", filename: "r.pdf", mimeType: "application/pdf", alt: "" };
const media = new Map([["p1", pic], ["d1", pdf]]);
const FULL = {
  date: "2027-01-05", starts: "2027-01-05", place: "Iganga", person: "Ann", role: "Member", summary: "Short", body: "<p>Words</p>", agreed: "yes",
  picture: { id: "p1" }, pictures: [{ picture: { id: "p1" }, caption: "Tree" }], document: { id: "d1" }, topics: "Education, Water",
  url: "https://youtu.be/dQw4w9WgXcQ", link: "https://example.org/", quote: "It helped", value: "73", source: "Register", answer: "Yes",
};
const full = (type, more) => parseEntry(type, { ...FULL, ...(type === "event" && { starts: "2027-01-05T09:00" }), ...more });
const listed = (type, data, props = {}, files = media) => {
  const page = parsePage({ content: [{ type: "Entries", props: { id: "e", heading: "List", type, which: "all", ...props } }] });
  return renderToStaticMarkup(<Blocks content={page.content} media={files} entries={{ now: "2027-01-01T00:00", lists: { [type]: [toCard(type, { slug: "a", title: "One title", data, publishedAt: "2027-01-01" })] } }} />);
};

describe.each(Object.keys(COLLECTIONS))("%s", (type) => {
  it("can be published when filled in, and shows in lists and on its page", () => {
    const data = full(type);
    expect(valueProblems(data, COLLECTIONS[type].fields, media)).toEqual([]);
    expect(listed(type, data)).toContain("One title");
    expect(listed(type, data)).not.toMatch(/b-hint|undefined|null/);
    if (COLLECTIONS[type].base) expect(renderToStaticMarkup(<EntryView type={type} title="One title" data={data} media={media} />)).not.toMatch(/b-hint|undefined|null/);
  });
  it("draws while still empty, and shows no private files", () => {
    expect(() => listed(type, parseEntry(type))).not.toThrow();
    expect(listed(type, full(type), {}, new Map())).not.toMatch(/\/media\/(?!cover\/)/);
  });
});

it("shows only the chosen topic", () => {
  const data = full("news");
  expect(listed("news", data, { topic: " water" })).toContain("One title");
  expect(listed("news", data, { topic: "Health" })).not.toContain("One title");
});

it("loads nothing from YouTube before someone presses play", () => {
  expect(listed("video", full("video"))).not.toMatch(/<iframe|youtube-nocookie|ytimg/);
});

it("checks every file of an entry, and keeps scripts out of partner links", () => {
  expect(filesOf(full("album"))).toHaveLength(1);
  expect(valueProblems(full("album"), COLLECTIONS.album.fields, new Map([["p1", { ...pic, consent: "UNCONFIRMED" }]])).join()).toMatch(/still private/);
  expect(valueProblems(full("album", { pictures: [] }), COLLECTIONS.album.fields, media)).toEqual(["Pictures is empty."]);
  expect(listed("partner", full("partner", { link: "javascript:alert(1)" }))).not.toMatch(/javascript/);
});
