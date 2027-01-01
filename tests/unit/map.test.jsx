import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Blocks } from "@/components/blocks/render";
import { inkOn } from "@/lib/blocks/colour";
import { isShortMap, mapEmbed, readPlace } from "@/lib/blocks/map";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { parsePage, publishProblems } = await import("@/lib/blocks/data");
const page = (type, props) => parsePage({ content: [{ type, props: { id: "b1", ...props } }] });
const html = (data, media = new Map()) => renderToStaticMarkup(<Blocks content={data.content} media={media} />);
const spot = { lat: 0.6092, lng: 33.4686, zoom: 13, name: "Iganga, Uganda", pin: true };

describe("the map", () => {
  it("reads a place from numbers and from addresses of Google Maps", () => {
    expect(readPlace("0.6092, 33.4686")).toEqual({ lat: 0.6092, lng: 33.4686 });
    expect(readPlace("https://www.google.com/maps/place/Iganga/@0.61,33.47,15z/data=!3d0.6123!4d33.4812")).toEqual({ lat: 0.6123, lng: 33.4812, zoom: 15 });
    expect(readPlace("https://www.google.com/maps/@-1.5,30.25,12.6z")).toEqual({ lat: -1.5, lng: 30.25, zoom: 13 });
    expect(readPlace("https://maps.google.com/?q=0.5,33.1")).toEqual({ lat: 0.5, lng: 33.1 });
  });
  it("refuses anything else", () => {
    for (const bad of ["", "Iganga", "99, 200", "https://evil.example/maps/@0.6,33.4,12z", "https://www.google.com.evil.example/maps/@0.6,33.4,12z", "%"]) expect(readPlace(bad), bad).toBeNull();
    expect([isShortMap("https://maps.app.goo.gl/AbC123"), isShortMap("https://evil.example/?https://maps.app.goo.gl/x")]).toEqual([true, false]);
  });
  it("shows the pin, or the town by its name, and only Google's own address", () => {
    expect(mapEmbed(spot)).toMatch(/^https:\/\/www\.google\.com\/maps\?q=0\.6092%2C33\.4686&z=13/);
    expect(mapEmbed({ ...spot, pin: false })).toContain("q=Iganga%2C+Uganda");
    const out = html(page("Map", { spot: { ...spot, name: '"><script>x</script>' } }));
    expect(out).not.toContain("<script>");
    expect(publishProblems(page("Map", {}), new Map()).join()).toMatch(/Place is empty/);
    expect(page("Map", { spot: { lat: 500, lng: 1 } }).content[0].props.spot).toBeNull();
  });
});

describe("settings of one section", () => {
  it("writes readable words on any colour, and refuses anything that is not a colour", () => {
    expect([inkOn("#ffffff"), inkOn("#000000"), inkOn("#1060b0")]).toEqual(["#111111", "#ffffff", "#ffffff"]);
    expect(html(page("RichText", { body: "<p>Hi</p>", look: { background: "own", colour: "#ffee00" } }))).toContain("background-color:#ffee00;color:#111111");
    expect(page("RichText", { look: { background: "own", colour: "red;}" } }).content[0].props.look.colour).toBe("");
  });
  it("shows a background picture only when visitors may see it", () => {
    const data = page("RichText", { body: "<p>Hi</p>", look: { background: "picture", backPicture: { id: "m1" } } });
    expect(html(data)).toContain("b-bg-plain");
    expect(html(data, new Map([["m1", { id: "m1", v: 3 }]]))).toMatch(/b-bg-picture/);
  });
  it("makes a safe name to link to, and keeps old pages as they were", () => {
    expect(html(page("RichText", { body: "<p>Hi</p>", look: { anchor: "Ways to give!" } }))).toContain('id="ways-to-give"');
    expect(html(page("RichText", { body: "<p>Hi</p>" }))).toContain('<section class="b-section b-bg-plain b-space-normal b-width-normal b-align-left b-show-all">');
  });
  it("keeps the place of words in text, and nothing else of their style", () => {
    const { body } = page("RichText", { body: '<p style="text-align:center;position:fixed">A <u>b</u></p>' }).content[0].props;
    expect(body).toBe('<p style="text-align:center">A <u>b</u></p>');
  });
});
