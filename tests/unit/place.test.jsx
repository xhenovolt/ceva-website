import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { Blocks } from "@/components/blocks/render";
import { parsePage } from "@/lib/blocks/data";
import { moved, onPhone, placing, STARTS } from "@/lib/blocks/place";

const picture = { id: "p", alt: "p", filename: "p", width: 16, height: 9 };
const media = new Map([["p", { ...picture, mimeType: "image/webp", consent: "CONFIRMED" }]]);
const spot = { x: 33.5, y: 12.5, width: 40, align: "right", phone: { x: 0, y: 80, width: 90 } };
const page = (type, props) => parsePage({ content: [{ type, props: { id: "b", ...props } }] });
const draw = (data) => renderToStaticMarkup(<Blocks content={data.content} media={media} />);

describe("words placed by hand", () => {
  it("move in small steps and stay inside", () => {
    expect(moved(spot, 0.5, -0.5)).toMatchObject({ x: 34, y: 12 });
    expect(moved(spot, 900, -900)).toMatchObject({ x: 100, y: 0 });
  });
  it("use the same place on a phone until it has its own", () => {
    expect(onPhone(STARTS.center)).toEqual({ x: 50, y: 50, width: 94 });
    expect(onPhone(spot)).toBe(spot.phone);
    expect(placing(spot).style).toMatchObject({ "--cx1": "33.5fr", "--cx2": "66.5fr", "--cw": "40%", "--py1": "80fr" });
  });
  it("work on slides, page openings, cards and galleries", () => {
    const pages = [
      page("Slides", { label: "x", items: [{ heading: "One", picture, words: "free", place: spot }] }), page("Hero", { heading: "One", picture, layout: "over", place: spot }),
      page("Cards", { words: "over", place: spot, items: [{ title: "One", picture }] }), page("Gallery", { words: "over", place: spot, items: [{ caption: "One", picture }] }),
    ];
    for (const data of pages) expect(draw(data)).toMatch(/b-place b-place-right" style="[^"]*--cx1:33.5fr/);
  });
  it("are left alone when the words are not on top, or the place is damaged", () => {
    expect(draw(page("Slides", { label: "x", items: [{ heading: "One", picture, words: "left", place: spot }] }))).not.toContain("b-place");
    expect(page("Slides", { label: "x", items: [{ heading: "One", place: { x: 400 } }] }).content[0].props.items[0].place).toBeNull();
  });
});
