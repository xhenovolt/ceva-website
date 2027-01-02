import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { parsePage, showsEntries } = await import("@/lib/blocks/data");
const { addPictures, insertFilm, insertFree, insertPictures, movePicture, picturePlaces, setPicture, setPlaced } = await import("@/lib/blocks/pictures");

const pic = (id) => ({ id, alt: id, filename: `${id}.jpg`, width: 10, height: 10 });
const { content } = parsePage({ content: [
  { type: "Hero", props: { id: "hero", heading: "Welcome", picture: pic("a") } },
  { type: "RichText", props: { id: "words", heading: "Only words" } },
  { type: "Cards", props: { id: "cards", heading: "Work", items: [{ title: "One", picture: pic("b") }, { title: "Two" }] } },
  { type: "Columns", props: { id: "columns", first: [{ type: "ImageText", props: { id: "inner", heading: "Inside", picture: pic("c") } }] } },
  { type: "Gallery", props: { id: "gallery", items: [{ picture: pic("d"), caption: "First" }, { picture: pic("e") }] } },
] });
const ids = (page) => picturePlaces(page).flatMap((s) => s.spots.map((spot) => spot.value?.id ?? null));
const at = (page, section) => picturePlaces(page).find((s) => s.id === section);

describe("the pictures of a page", () => {
  it("finds every place in the order of the page, also empty ones and those in columns", () => {
    expect(ids(content)).toEqual(["a", "b", null, "c", "d", "e"]);
    expect(at(content, "words").spots).toEqual([]);
    expect(at(content, "cards").spots.map((s) => s.label)).toEqual(["One", "Two"]);
    expect(at(content, "inner")).toMatchObject({ heading: "Inside", index: null, spots: [{ keep: true }] });
  });
  it("changes one picture and nothing else", () => {
    const next = setPicture(content, at(content, "cards").spots[1], pic("new"));
    expect(ids(next)).toEqual(["a", "b", "new", "c", "d", "e"]);
    expect(ids(content)).toEqual(["a", "b", null, "c", "d", "e"]);
    expect(ids(setPicture(content, at(content, "inner").spots[0], pic("new")))[3]).toBe("new");
    expect(next[0]).toBe(content[0]);
  });
  it("keeps a card without its picture, but takes the whole entry out of a gallery", () => {
    expect(setPicture(content, at(content, "cards").spots[0], null)[2].props.items).toHaveLength(2);
    expect(setPicture(content, at(content, "gallery").spots[0], null)[4].props.items).toMatchObject([{ picture: { id: "e" } }]);
  });
  it("moves and adds gallery pictures, up to the limit", () => {
    const { spots, more } = at(content, "gallery");
    expect(movePicture(content, spots[0], 1)[4].props.items[1].caption).toBe("First");
    expect(movePicture(content, spots[0], -1)[4].props.items[0].caption).toBe("First");
    expect(more.room).toBe(98);
    expect(addPictures(content, more, Array.from({ length: 120 }, () => pic("x")))[4].props.items).toHaveLength(100);
  });
  it("adds a new section that the page accepts as it is", () => {
    const next = insertPictures(content, 1, [pic("x"), pic("y")], "Gallery-1");
    expect(ids(next).slice(0, 3)).toEqual(["a", "x", "y"]);
    expect(parsePage({ content: next }).content).toEqual(next);
  });
});

it("knows which pages list a kind of entry, leaving out hidden lists", () => {
  const list = (look) => parsePage({ content: [{ type: "Entries", props: { id: "l", type: "event", look } }] }).content;
  expect(showsEntries(list({}), "event")).toBe(true);
  expect(showsEntries(list({}), "news")).toBe(false);
  expect(showsEntries(list({ hidden: true }), "event")).toBe(false);
});

describe("placing by hand from the pictures screen", () => {
  it("changes only the chosen section, also inside columns, and adds new ones in between", () => {
    const { content } = parsePage({ content: [{ type: "RichText", props: { id: "a" } }, { type: "Columns", props: { id: "b", first: [{ type: "Quote", props: { id: "c" } }] } }] });
    const inner = picturePlaces(content).find((s) => s.id === "c");
    const next = setPlaced(content, inner, { placed: [{ picture: { id: "p" } }] });
    expect(next[1].props.first[0].props.look.placed).toHaveLength(1);
    expect(next[0]).toBe(content[0]);
    expect(parsePage({ content: insertFilm(insertFree(next, 1, "free", { height: "medium" }), 0, { id: "v" }, "film") }).content.map((s) => s.type)).toEqual(["PictureOnly", "RichText", "Free", "Columns"]);
  });
});

describe("a page with a shared section", () => {
  it("is listed like any other, with no places of its own", () => {
    const page = parsePage({ content: [{ type: "Shared", props: { id: "s", section: "b387ea57-03f8-4f6c-bfec-353dc8dc9d37" } }, { type: "Hero", props: { id: "h", heading: "Hi", picture: pic("a") } }] });
    expect(picturePlaces(page.content).map((s) => s.spots.length)).toEqual([0, 1]);
  });
});
