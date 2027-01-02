import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { processVideo } = await import("@/lib/media/video");
const { parsePage, publishProblems, mediaIds } = await import("@/lib/blocks/data");
const { addFilm, picturePlaces, setFilm, setPicture } = await import("@/lib/blocks/pictures");
const { Blocks } = await import("@/components/blocks/render");

const box = (type, ...parts) => { const body = Buffer.concat(parts.map((p) => Buffer.from(p))); const head = Buffer.alloc(8); head.writeUInt32BE(body.length + 8); head.write(type, 4, "latin1"); return Buffer.concat([head, body]); };
const GPS = "+00.6092+033.4686/";
const hdlr = (kind) => box("mdia", box("hdlr", Buffer.alloc(8), kind, Buffer.alloc(12)), box("minf", kind === "vide" ? "avc1" : "mebx"));
const film = (codec = hdlr("vide")) => Buffer.concat([box("ftyp", "qt  "), box("mdat", "pictures"), box("moov", box("mvhd", "12345678"), box("trak", codec, box("udta", GPS)), box("trak", hdlr("meta"), box("udta", GPS)), box("udta", box("©xyz", GPS)), box("meta", GPS))]);

describe("a video that someone uploads", () => {
  it("loses its position notes, and nothing moves inside the file", () => {
    const before = film();
    const { body, mimeType } = processVideo(Buffer.from(before));
    expect(mimeType).toBe("video/mp4");
    expect(body.length).toBe(before.length);
    expect(body.includes(GPS)).toBe(false);
    expect(body.includes("pictures")).toBe(true);
    expect(body.includes("avc1")).toBe(true);
  });
  it("is refused when browsers cannot play it, or it is something else", () => {
    expect(() => processVideo(film(box("mdia", "hvc1")))).toThrow(/HEVC/);
    expect(() => processVideo(Buffer.from("<html>not a video at all</html>"))).toThrow(/not allowed/);
    expect(() => processVideo(film().subarray(0, 60))).toThrow(/damaged/);
  });
});

const ref = (id) => ({ id, alt: id, filename: id, width: 16, height: 9 });
const media = (extra = {}) => new Map([["p", { ...ref("p"), mimeType: "image/webp", consent: "CONFIRMED" }], ["v", { ...ref("v"), mimeType: "video/mp4", consent: "CONFIRMED", ...extra }]]);
const page = (type, props) => parsePage({ content: [{ type, props: { id: "b", ...props } }] });
const draw = (data, files = media()) => renderToStaticMarkup(<Blocks content={data.content} media={files} />);

describe("videos on a page", () => {
  it("puts the words of a slide where staff want them", () => {
    const data = page("Slides", { label: "Work", items: [{ heading: "One", video: ref("v"), words: "center", shade: "strong" }, { heading: "Two", picture: ref("p") }, { heading: "Three", words: "none", videoUrl: "https://youtu.be/dQw4w9WgXcQ" }] });
    const html = draw(data);
    expect(html).toMatch(/b-slide-center [^"]*b-slide-over b-shade-words" style="--shade:86%"/);
    expect(html).toContain("<video");
    expect(html).toContain("b-slide-left");
    expect(html).toContain("youtu.be");
    expect(mediaIds(data.content)).toEqual(["v", "p"]);
    expect(publishProblems(data, media())).toEqual([]);
  });
  it("lets a slide show only its picture or video, with no words and no shade", () => {
    const data = page("Slides", { label: "Our work", items: [{ video: ref("v"), words: "center" }, { picture: ref("p") }, { heading: "Clear", picture: ref("p"), words: "top", shadeOn: "none", shade: 0 }] });
    const html = draw(data);
    expect(publishProblems(data, media())).toEqual([]);
    expect(html.match(/b-slide-none/g)).toHaveLength(2);
    expect(html).toContain('<h1 class="sr-only">Our work</h1>');
    expect(html).toContain("b-shade-none");
    expect(html).not.toMatch(/b-shade-(words|all)/);
    expect(publishProblems(page("Slides", { label: "x", items: [{ body: "Words only" }] }), media()).join()).toMatch(/Heading.* is empty/);
  });
  it("keeps a video private until consent, and falls back to the picture", () => {
    const data = page("Gallery", { items: [{ picture: ref("p"), video: ref("v") }] });
    expect(publishProblems(data, media({ consent: "UNCONFIRMED" })).join()).toMatch(/still private/);
    const html = draw(data, new Map([["p", ref("p")]]));
    expect(html).toContain("<img");
    expect(html).not.toContain("<video");
  });
  it("accepts a video where a picture is needed, but not nothing", () => {
    expect(publishProblems(page("Gallery", { items: [{ video: ref("v") }] }), media())).toEqual([]);
    expect(publishProblems(page("Gallery", { items: [{ caption: "Empty" }] }), media())).toEqual(["Gallery: choose a picture or a video."]);
    expect(publishProblems(page("Video", { title: "Our work", video: ref("v") }), media())).toEqual([]);
  });
  it("lets staff swap a picture for a video from the picture view", () => {
    const { content } = page("Gallery", { items: [{ picture: ref("p") }] });
    const spot = (c) => picturePlaces(c)[0].spots[0];
    const both = setFilm(content, spot(content), ref("v"));
    expect(both[0].props.items[0]).toMatchObject({ picture: { id: "p" }, video: { id: "v" } });
    const alone = setPicture(both, spot(both), null);
    expect(alone[0].props.items).toMatchObject([{ picture: null, video: { id: "v" } }]);
    expect(setFilm(alone, spot(alone), null)[0].props.items).toEqual([]);
    expect(addFilm(content, picturePlaces(content)[0].more, ref("v"))[0].props.items).toHaveLength(2);
  });
});

describe("the still of a video", () => {
  it("shows while the video loads, unless staff chose a picture", () => {
    const still = media({ hasCover: true, v: 5 });
    expect(draw(page("Video", { video: ref("v") }), still)).toMatch(/poster="\/media\/v\?w=960&amp;v=5"[^>]*preload="none"|preload="none"[^>]*poster="\/media\/v\?w=960&amp;v=5"/);
    expect(draw(page("Cards", { items: [{ title: "One", video: ref("v"), picture: ref("p") }] }), still)).toMatch(/poster="\/media\/p\?/);
    expect(draw(page("Video", { video: ref("v") }))).not.toContain("poster=");
  });
  it("is kept beside the video", async () => {
    const { coverKey } = await import("@/lib/media/rules");
    expect(coverKey("media/abc/original.mp4")).toBe("media/abc/cover.webp");
  });
});
