import { describe, expect, it, vi } from "vitest";
import { buildPage, CONTACT_FORM, NEWS, PAGES, PHOTOS } from "../../prisma/content.mjs";
import { formSchema } from "@/lib/forms/rules";
vi.mock("server-only", () => ({}));
const { parsePage, publishProblems, walkFields } = await import("@/lib/blocks/data");
const photos = new Map(PHOTOS.map(([key, filename, alt]) => [key, { id: key, filename, alt, width: 100, height: 100 }]));
const forms = new Map([[CONTACT_FORM.id, { ...CONTACT_FORM, active: true }]]);
const live = PAGES.filter((p) => p.publish);

describe("CEVA's starting pages", () => {
  it.each(PAGES.map((p) => [p.path, p]))("%s is valid, with and without pictures", (_path, page) => {
    parsePage(buildPage(page, photos));
    const data = parsePage(buildPage(page));
    if (page.publish) expect(publishProblems(data, new Map(), new Map(), forms)).toEqual([]);
    else expect(page.note).toMatch(/^Needs content from CEVA/);
  });
  it("has a contact form that passes the rules staff have to follow", () => {
    expect(formSchema.parse(CONTACT_FORM)).toMatchObject({ name: CONTACT_FORM.name, fields: CONTACT_FORM.fields });
  });
  it("keeps news with gaps from going live", () => {
    for (const item of NEWS) { expect(item.body).toMatch(/Needs content from CEVA/); expect(photos.has(item.photo)).toBe(true); }
  });
  it("starts photos of people as unconfirmed", () => {
    expect(PHOTOS.filter(([, , , consent]) => consent).map(([key]) => key)).toEqual(["materials"]);
  });
  it("has no links to pages that are not live", () => {
    const paths = new Set(live.map((p) => p.path));
    for (const page of live) {
      const data = parsePage(buildPage(page));
      walkFields(data.content, (value, f) => {
        const links = f.kind === "link" && value ? [value] : f.kind === "richText" ? [...value.matchAll(/href="([^"]+)"/g)].map((m) => m[1]) : [];
        for (const href of links.filter((h) => h.startsWith("/"))) expect(paths, `${page.path} links to ${href}`).toContain(href);
      });
    }
  });
  it("links to sections only on the page that has them", () => {
    for (const page of live) {
      const { content } = parsePage(buildPage(page));
      const names = content.map((b) => (b.props.look?.anchor ?? "").replace(/ /g, "-"));
      for (const [, name] of JSON.stringify(content).matchAll(/"#([^"]+)"/g)) expect(names, `${page.path} links to #${name}`).toContain(name);
    }
  });
  it("only uses photos that are in the list, and keeps search text short", () => {
    const used = [...JSON.stringify(PAGES).matchAll(/"photo":"([^"]+)"/g)].map((m) => m[1]).filter((k) => !photos.has(k));
    expect(used).toEqual([]);
    for (const { seo } of live) { expect(seo.title.length).toBeLessThanOrEqual(70); expect(seo.description.length).toBeLessThanOrEqual(170); }
  });
});
