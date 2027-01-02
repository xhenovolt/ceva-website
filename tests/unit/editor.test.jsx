import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BLOCKS } from "@/components/blocks";
import { ABOUT, findBlocks, firstWords, LOOK_PARTS, matters, partOf, READY, readyProps, TYPED } from "@/lib/blocks/about";
import { initialValues, look } from "@/lib/blocks/fields";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { parsePage } = await import("@/lib/blocks/data");

const Mark = ({ name }) => <i data-typed={name} />;
const shape = /^[phtboad]\d+,\d+,\d+,\d+$/;

describe("what the editor shows about a block", () => {
  it("has a drawing and a description for every block, and for nothing else", () => {
    expect(Object.keys(ABOUT).sort()).toEqual(Object.keys(BLOCKS).sort());
    for (const { says, draw } of [...Object.values(ABOUT), ...READY.map((r) => ({ says: r.name, draw: r.draw }))]) {
      expect(says.length).toBeGreaterThan(8);
      for (const part of draw.split(" ")) {
        expect(part).toMatch(shape);
        const [x, y, w, h] = part.slice(1).split(",").map(Number);
        expect(x + w).toBeLessThanOrEqual(48);
        expect(y + h).toBeLessThanOrEqual(32);
      }
    }
  });
  it("offers every setting of the look exactly once", () => {
    expect(LOOK_PARTS.flatMap(([, names]) => names).sort()).toEqual(Object.keys(look.fields).sort());
  });
  it("puts pictures and words under Content, and arrangement under Options", () => {
    const { fields } = BLOCKS.Gallery;
    expect([partOf("heading", fields.heading), partOf("items", fields.items), partOf("layout", fields.layout), partOf("look", fields.look)]).toEqual(["content", "content", "options", "look"]);
    expect(partOf("type", BLOCKS.Entries.fields.type)).toBe("content");
  });
  it("hides only settings that do nothing just now", () => {
    expect(matters("colour", { background: "plain" })).toBe(false);
    expect(matters("colour", { background: "own" })).toBe(true);
    expect(matters("place", { layout: "beside" })).toBe(false);
    expect(matters("place", { layout: "over" })).toBe(true);
    expect(matters("shade", { words: "over", shadeOn: "none" })).toBe(false);
    expect(matters("filmSeconds", { seconds: "0" })).toBe(false);
    expect(matters("heading", {})).toBe(true);
  });
});

describe("ready-made sections", () => {
  it("keep every setting after they are saved, and say nothing about CEVA", () => {
    for (const ready of READY) {
      const props = readyProps(ready, BLOCKS[ready.type], initialValues);
      const saved = parsePage({ content: [{ type: ready.type, props: { ...props, id: "x-1" } }] }).content[0].props;
      expect(saved).toMatchObject(props);
      expect(props.heading ?? "").toBe("");
    }
  });
  it("leaves the starting values of the block alone", () => {
    readyProps(READY[0], BLOCKS.Hero, initialValues);
    expect(BLOCKS.Hero.initial.layout).toBe("beside");
  });
});

describe("words typed on the page", () => {
  it("names only boxes for plain words", () => {
    for (const [type, names] of Object.entries(TYPED)) for (const name of names.split(" ")) {
      const fields = BLOCKS[type].fields, field = fields[name] ?? fields.items?.fields[name];
      expect(["text", "longText"], `${type} ${name}`).toContain(field?.kind);
    }
  });
  it("still draws every block when its words are replaced by something to type in", () => {
    for (const [type, names] of Object.entries(TYPED)) {
      const typed = new Set(names.split(" ")), marks = {};
      const swap = (fields, props) => Object.fromEntries(Object.entries(props).map(([name, value]) => [name,
        name === "items" ? [swap(fields.items.fields, initialValues(fields.items.fields))] : typed.has(name) && fields[name] ? (marks[name] = <Mark name={name} />) : value]));
      const props = swap(BLOCKS[type].fields, BLOCKS[type].initial), Block = BLOCKS[type].render;
      const links = { mainLink: "/a", otherLink: "/a", buttonLink: "/a", moreLink: "/a", href: "/a" };
      const full = { ...props, ...Object.fromEntries(Object.entries(links).filter(([k]) => k in props)), ...(props.items && { items: props.items.map((item) => ({ ...item, ...Object.fromEntries(Object.entries(links).filter(([k]) => k in item)) })) }) };
      const html = renderToStaticMarkup(<Block {...full} id="x" puck={{ isEditing: true }} />);
      expect(Object.values(marks).every(isValidElement)).toBe(true);
      if (["heading", "quote"].some((n) => typed.has(n)) && type !== "Map") expect(html, type).toContain("data-typed");
    }
  });
});

describe("finding a section", () => {
  const list = Object.entries(ABOUT).map(([type, a]) => ({ type, name: BLOCKS[type].label, ...a }));
  it("looks in names and descriptions", () => {
    expect(findBlocks("youtube", list)).toEqual([]);
    expect(findBlocks("PAYPAL", list).map((b) => b.type)).toEqual(["Donate"]);
    expect(findBlocks("photo", list).map((b) => b.type)).toContain("Gallery");
  });
  it("knows a section by its first words", () => {
    expect(firstWords({ props: { heading: "", body: "<p>Hello &amp; <b>welcome</b></p>" } })).toBe("Hello & welcome");
    expect(firstWords({ props: { items: [{ title: "A".repeat(90) }] } })).toHaveLength(58);
    expect(firstWords({ props: {} })).toBe("");
  });
});
