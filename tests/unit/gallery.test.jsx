import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Blocks } from "@/components/blocks/render";
import { atTheEndTooSoon } from "@/components/blocks/video-player";
import { groupsOf } from "@/lib/blocks/groups";
import { addAddress, picturePlaces, setPlaced, setWords } from "@/lib/blocks/pictures";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { parsePage } = await import("@/lib/blocks/data");
const page = (type, props = {}) => parsePage({ content: [{ type, props: { id: "b1", ...props } }] });
const html = (data, more) => renderToStaticMarkup(<Blocks content={data.content} media={new Map([["p", photo]])} {...more} />);
const photo = { id: "p", alt: "People at a meeting", filename: "a.webp", width: 800, height: 600 };
const film = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

describe("a gallery with groups", () => {
  const items = [{ picture: photo, caption: "Books", group: "Education", about: "A day in May" }, { videoUrl: film, caption: "Film", group: " education " }, { picture: photo, group: "Water" }];
  it("makes one group of names that differ only in capitals and spaces", () => {
    expect(groupsOf([...items, { group: "" }])).toEqual([{ key: "education", name: "Education" }, { key: "water", name: "Water" }]);
  });
  it("shows captions, groups and buttons with how many there are", () => {
    const out = html(page("Gallery", { layout: "grid", items }));
    for (const words of ["<strong>Books</strong>", "A day in May", "All <span>3</span>", "Photos <span>2</span>", "Videos <span>1</span>", "Education <span>2</span>", "Water <span>1</span>"]) expect(out).toContain(words);
  });
  it("has no buttons when they are switched off, or when there is nothing to choose", () => {
    expect(html(page("Gallery", { items, choose: false }))).not.toContain("b-choices");
    expect(html(page("Gallery", { items: [{ picture: photo }, { picture: photo }] }))).not.toContain("b-choices");
  });
  it("lets staff write the words and add a video by its address beside the pictures", () => {
    const { content } = page("Gallery", { items });
    const [section] = picturePlaces(content);
    expect(section.spots[0].words.value).toEqual({ caption: "Books", about: "A day in May", group: "Education" });
    expect(setWords(content, section.spots[2], { caption: "A pump" })[0].props.items[2]).toMatchObject({ caption: "A pump", group: "Water" });
    expect(addAddress(content, section.more)[0].props.items).toHaveLength(4);
    expect(setPlaced(content, section, { width: "edge" })[0].props.look.width).toBe("edge");
  });
});

it("draws a section from edge to edge, with words under the picture on phones if staff want that", () => {
  const out = html(page("Hero", { heading: "Hello", layout: "over", phones: "under", picture: photo, look: { width: "edge" } }));
  expect(out).toContain("b-width-edge");
  expect(out).toContain("b-phones-under");
});

describe("the campaign on a page", () => {
  const campaign = { text: "School support", details: "For children", target: 200, raised: 50, currency: "USD", picture: photo };
  it("shows how far it is, and nothing at all while none is running", () => {
    const out = html(page("Campaign"), { campaign });
    for (const words of ["25%", "USD 200", "USD 50", "For children"]) expect(out).toContain(words);
    expect(html(page("Campaign"))).toBe("");
  });
});

it("knows a live broadcast by being at its end at once", () => {
  expect(atTheEndTooSoon({ length: 7200, currentTime: 7199, since: 4000 })).toBe(true);
  expect(atTheEndTooSoon({ length: 60, currentTime: 59, since: 61_000 })).toBe(false);
  expect(atTheEndTooSoon({ length: 60, currentTime: 3, since: 3000 })).toBe(false);
});
