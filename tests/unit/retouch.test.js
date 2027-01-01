import { describe, expect, it } from "vitest";
import { boxOf, heal, hide, NO_TONES, setBackdrop, suggest, toMatte, tune } from "@/lib/media/retouch";

const make = (width, height, colour) => { const data = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([...colour(x, y), 255], (y * width + x) * 4); return { data, width, height }; };
const maskOf = (width, height, test) => Uint8ClampedArray.from({ length: width * height }, (_, p) => (test(p % width, Math.floor(p / width)) ? 255 : 0));
const at = ({ data, width }, x, y) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

describe("the photo editor's tools", () => {
  it("leave a photo as it is when every slider is at nought", () => {
    const photo = make(20, 10, (x, y) => [x * 9, y * 20, 90]);
    expect([...tune(photo, NO_TONES).data]).toEqual([...photo.data]);
  });
  it("suggest more light for a dark photo than for a bright one", () => {
    expect(suggest(make(40, 40, () => [40, 40, 40])).exposure).toBeGreaterThan(suggest(make(40, 40, () => [200, 200, 200])).exposure);
  });
  it("heal a spot so that the colours around it go on", () => {
    const slope = (x, y) => [60 + x, 90 + y, 120];
    const spot = (x, y) => (x - 40) ** 2 + (y - 40) ** 2 < 36;
    const healed = heal(make(80, 80, (x, y) => (spot(x, y) ? [255, 0, 0] : slope(x, y))), maskOf(80, 80, (x, y) => (x - 40) ** 2 + (y - 40) ** 2 < 64));
    at(healed, 40, 40).slice(0, 3).forEach((n, c) => expect(Math.abs(n - slope(40, 40)[c])).toBeLessThan(8));
    expect(at(healed, 5, 5)).toEqual([...slope(5, 5), 255]);
  });
  it("heal even when there is no other piece to borrow", () => {
    const healed = heal(make(12, 12, (x) => (x > 2 && x < 9 ? [255, 0, 0] : [50, 50, 50])), maskOf(12, 12, (x) => x > 1 && x < 10));
    expect(at(healed, 6, 6)[0]).toBeLessThan(120);
  });
  it("hide a face under squares that hold no detail", () => {
    const hidden = hide(make(70, 70, (x, y) => [(x * 37 + y * 91) % 256, 0, 0]), maskOf(70, 70, (x, y) => x >= 10 && x < 52 && y >= 10 && y < 52));
    expect(at(hidden, 11, 11)).toEqual(at(hidden, 14, 14));
  });
  it("take the background away, or put a colour there", () => {
    const photo = make(10, 10, () => [10, 20, 30]), matte = maskOf(10, 10, (x) => x < 5);
    expect([at(setBackdrop(photo, matte, { kind: "clear" }), 8, 5)[3], at(setBackdrop(photo, matte, { kind: "clear" }), 2, 5)]).toEqual([0, [10, 20, 30, 255]]);
    expect(at(setBackdrop(photo, matte, { kind: "white" }), 8, 5)).toEqual([255, 255, 255, 255]);
    expect(at(setBackdrop(photo, matte, { kind: "blur" }), 2, 5).slice(0, 3)).toEqual([10, 20, 30]);
  });
  it("finds what was painted, and enlarges a cut-out", () => {
    expect(boxOf(maskOf(9, 9, (x, y) => x === 4 && y === 7), 9, 9)).toEqual({ left: 4, top: 7, right: 4, bottom: 7 });
    expect(boxOf(new Uint8ClampedArray(81), 9, 9)).toBeNull();
    const big = toMatte([0, 1, 0, 1], 2, 2, 8, 8);
    expect([big[0], big[7]]).toEqual([0, 255]);
  });
});
