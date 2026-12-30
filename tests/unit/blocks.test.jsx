import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BLOCKS } from "@/components/blocks";
import { Blocks } from "@/components/blocks/render";
import { safeHref, videoEmbed } from "@/lib/blocks/fields";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { mediaIds, parsePage, publishProblems } = await import("@/lib/blocks/data");

const block = (type, props = {}) => ({ type, props: { id: `${type}-${JSON.stringify(props).length}`, ...props } });
const page = (...content) => parsePage({ content });
const html = (data, media = new Map()) => renderToStaticMarkup(<Blocks content={data.content} media={media} />);
const good = { id: "m1", alt: "A meeting", consent: "CONFIRMED", mimeType: "image/webp", filename: "a.jpg", width: 1000, height: 500 };

describe("page data", () => {
  it("fills in every setting, and every new block draws without showing editor hints", () => {
    for (const type of Object.keys(BLOCKS)) {
      const data = page(block(type));
      expect(Object.keys(data.content[0].props).sort()).toEqual([...Object.keys(BLOCKS[type].fields), "id"].sort());
      expect(html(data)).not.toMatch(/b-hint/);
    }
  });
  it("refuses unknown blocks and columns inside columns", () => {
    expect(() => page(block("Script"))).toThrow();
    expect(() => page(block("Columns", { first: [block("Columns")] }))).toThrow();
    expect(page(block("Columns", { first: [block("Quote")] })).content[0].props.first).toHaveLength(1);
  });
  it("removes scripts, handlers and unsafe links from rich text", () => {
    const body = '<p onclick="x()">Hi<script>alert(1)</script> <a href="javascript:alert(1)">a</a> <a href="https://x.org/">b</a><img src=x onerror=y></p>';
    const out = html(page(block("RichText", { body })));
    expect(out).not.toMatch(/script|onclick|onerror|<img/);
    expect(out).toContain('href="https://x.org/"');
  });
});

describe("links", () => {
  it.each(["/about", "https://cevacdo.org/x", "mailto:a@b.org", "tel:+256700000000", "#team"])("allows %s", (v) => expect(safeHref(v)).toBe(v));
  it.each(["javascript:alert(1)", " JAVASCRIPT:x", "//evil.org", "/\\evil.org", "data:text/html,x", "http://x.org", "about", ""])("refuses %s", (v) => expect(safeHref(v)).toBeNull());
  it("only embeds YouTube and Vimeo", () => {
    expect(videoEmbed("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1")).toContain("dQw4w9WgXcQ");
    expect(videoEmbed("https://vimeo.com/12345")).toContain("/12345");
    expect(videoEmbed("https://youtube.com.evil.org/watch?v=dQw4w9WgXcQ")).toBeNull();
  });
});

describe("publishing checks", () => {
  const hero = (o) => block("Hero", { heading: "Hello", ...o });
  it("passes a finished page", () => {
    expect(publishProblems(page(hero({ picture: { id: "m1" } })), new Map([["m1", good]]))).toEqual([]);
  });
  it("names empty settings, bad links and private or missing pictures", () => {
    const data = page(hero({ heading: "", mainLink: "about", picture: { id: "m1" } }), block("Gallery", { items: [{ picture: { id: "gone" } }] }));
    const problems = publishProblems(data, new Map([["m1", { ...good, consent: "UNCONFIRMED" }]])).join("\n");
    expect(problems).toMatch(/Heading is empty/);
    expect(problems).toMatch(/not a working link/);
    expect(problems).toMatch(/a\.jpg” is still private/);
    expect(problems).toMatch(/no longer in the library/);
    expect(mediaIds(data.content)).toEqual(["m1", "gone"]);
  });
  it("ignores hidden sections, but not a page with nothing else", () => {
    const hidden = block("RichText", { look: { hidden: true } });
    expect(publishProblems(page(hero(), hidden), new Map())).toEqual([]);
    expect(publishProblems(page(hidden), new Map())).toEqual(["Add at least one section."]);
  });
});

describe("what visitors get", () => {
  it("leaves out hidden sections and pictures it was not given", () => {
    const data = page(block("Hero", { heading: "Shown", picture: { id: "m1", alt: "secret alt" } }), block("Hero", { heading: "Not shown", look: { hidden: true } }));
    expect(html(data)).not.toMatch(/<img|secret alt|Not shown/);
    expect(html(data, new Map([["m1", good]]))).toContain('alt="A meeting"');
  });
  it("uses one main heading", () => {
    expect(html(page(block("Hero", { heading: "One" }), block("Hero", { heading: "Two" }))).match(/<h1/g)).toHaveLength(1);
  });
});

describe("shared sections", async () => {
  const { parseSection, sharedIds } = await import("@/lib/blocks/data");
  const shared = page(block("Shared", { section: { id: "s1", name: "Appeal" } }));
  const inside = parseSection({ content: [block("Hero", { heading: "Same everywhere", picture: { id: "m1" } })] }).content;

  it("shows the section's own content, below the page's main heading", () => {
    const out = renderToStaticMarkup(<Blocks content={shared.content} media={new Map([["m1", good]])} sections={new Map([["s1", inside]])} />);
    expect(out).toContain("<h2>Same everywhere</h2>");
    expect(out).toContain('alt="A meeting"');
    expect(html(shared)).toBe("");
    expect(sharedIds(shared.content)).toEqual(["s1"]);
  });
  it("cannot sit inside another shared section or a column", () => {
    expect(() => parseSection({ content: [block("Shared")] })).toThrow();
    expect(() => page(block("Columns", { first: [block("Shared")] }))).toThrow();
  });
  it("must be published before a page that shows it", () => {
    const check = (rows) => publishProblems(shared, new Map(), new Map(rows));
    expect(check([["s1", { name: "Appeal", published: {} }]])).toEqual([]);
    expect(check([["s1", { name: "Appeal", published: null }]])[0]).toMatch(/“Appeal” has not been published/);
    expect(check([])[0]).toMatch(/no longer exists/);
  });
});

describe("ready-made templates", async () => {
  const { BUILT_IN, getTemplateData } = await import("@/lib/templates");
  it.each(Object.keys(BUILT_IN))("%s opens in the editor, and cannot go live unfinished", async (key) => {
    const data = await getTemplateData(key);
    expect(data.content).toHaveLength(BUILT_IN[key].blocks.length);
    expect(publishProblems(data, new Map()).length).toBeGreaterThan(0);
  });
});
