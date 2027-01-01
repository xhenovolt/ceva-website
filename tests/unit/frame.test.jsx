import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Visual } from "@/components/blocks/visual";
import { emptyPage, parsePage } from "@/lib/blocks/data";
import { picturePlaces, setFrame } from "@/lib/blocks/pictures";
import { framing, spotOf, USUAL_FRAME } from "@/lib/media/frame";

vi.mock("server-only", () => ({}));

const tall = { id: "a", alt: "Tall", width: 464, height: 1040, v: 1 };
const wide = { id: "b", alt: "Wide", width: 2400, height: 1800, v: 1 };

describe("fitting pictures into their space", () => {
  it("fills with a picture of a similar shape, and shows all of a very different one", () => {
    expect([framing(undefined, wide, 16 / 9).fit, framing(undefined, tall, 16 / 9).fit, framing(undefined, null, 16 / 9).fit]).toEqual(["fill", "whole", "fill"]);
    expect(framing({ ...USUAL_FRAME, fit: "fill" }, tall, 16 / 9).fit).toBe("fill");
  });
  it("keeps heads in view, then the spot from the library, then what staff chose for this place", () => {
    expect([spotOf(null, tall, 4 / 3).y, spotOf(null, wide, 16 / 9).y, spotOf(null, { ...tall, focalY: 0.8 }, 4 / 3).y, spotOf({ x: null, y: 0.1 }, { ...tall, focalY: 0.8 }, 4 / 3).y]).toEqual([0.25, 0.5, 0.8, 0.1]);
  });
  it("puts a soft copy behind a picture that is shown whole, and never cuts on the server", () => {
    const html = renderToStaticMarkup(<Visual of={{ picture: tall }} ratio="16x9" />);
    expect(html).toContain("b-frame-back");
    expect(html).not.toContain("ratio=");
    expect(renderToStaticMarkup(<Visual of={{ picture: wide, frame: { fit: "fill", zoom: 2, x: 0.2, y: 0.4 } }} ratio="16x9" />)).toContain("--spot:20% 40%;--zoom:2");
  });
  it("gives old pages the usual fit, cleans bad values, and lets staff change one slide", () => {
    const page = (frame) => parsePage({ ...emptyPage(), content: [{ type: "Slides", props: { id: "s", label: "x", items: [{ heading: "One", words: "bottom", frame }, { heading: "Two" }] } }] }).content;
    expect(page(undefined)[0].props.items[0].frame).toEqual(USUAL_FRAME);
    expect(page({ fit: "url(x)", zoom: 99, x: 5, y: "no" })[0].props.items[0].frame).toEqual(USUAL_FRAME);
    const content = page(undefined);
    const spots = picturePlaces(content)[0].spots;
    expect(spots.map((s) => s.frame.ratio)).toEqual(["16x9", "4x3"]);
    const next = setFrame(content, spots[0], { ...USUAL_FRAME, zoom: 1.5 });
    expect(next[0].props.items.map((i) => i.frame.zoom)).toEqual([1.5, 1]);
  });
});
