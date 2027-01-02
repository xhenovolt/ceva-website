import { describe, expect, it } from "vitest";
import { leadsHere, markOf, mayShow, money, reached } from "@/lib/campaign";
import { announcementForm, announcementNow, brandSchema, toBox } from "@/lib/brand";

const form = (o) => announcementForm.safeParse({ on: "on", text: "Meeting on Friday", linkLabel: "", link: "", tone: "accent", from: "", until: "", ...o });
const problem = (o) => form(o).error?.issues[0].message;

describe("announcement", () => {
  it("reads Uganda time, and shows it back the same way", () => {
    const { data } = form({ from: "2027-01-05T09:00" });
    expect(data.from).toBe("2027-01-05T06:00:00.000Z");
    expect(toBox(data.from)).toBe("2027-01-05T09:00");
    expect(toBox(null)).toBe("");
  });
  it("explains what is wrong", () => {
    expect(problem({})).toBeUndefined();
    expect(problem({ text: " " })).toMatch(/Write the announcement/);
    expect(problem({ on: undefined, text: "" })).toBeUndefined();
    expect(problem({ link: "javascript:alert(1)", linkLabel: "Go" })).toMatch(/does not look right/);
    expect(problem({ link: "/contact" })).toMatch(/both its words/);
    expect(problem({ from: "2027-01-05T09:00", until: "2027-01-05T09:00" })).toMatch(/after the start/);
  });
  it("starts and ends on time", () => {
    const { data } = form({ from: "2027-01-05T09:00", until: "2027-01-06T09:00" });
    const at = (iso) => announcementNow(data, Date.parse(iso));
    expect(at("2027-01-05T05:59:00Z")).toEqual({ show: false, changes: true });
    expect(at("2027-01-05T06:00:00Z")).toEqual({ show: true, changes: true });
    expect(at("2027-01-06T06:00:00Z")).toEqual({ show: false, changes: false });
    expect(announcementNow(form({}).data)).toEqual({ show: true, changes: false });
    expect(announcementNow(form({ on: undefined }).data).show).toBe(false);
    expect(announcementNow(undefined).show).toBe(false);
  });
});

it("starts with CEVA's own emblem and name", () => {
  expect(brandSchema.parse({})).toEqual({ logo: null, icon: null, showName: true });
});

describe("a campaign", () => {
  it("reads amounts as people type them", () => {
    expect(form({ target: "5,000,000", raised: "1 200 000" }).data).toMatchObject({ target: 5_000_000, raised: 1_200_000, currency: "UGX", where: "both" });
    expect(form({ target: "", raised: "" }).data).toMatchObject({ target: null, raised: null });
    expect(problem({ target: "5m" })).toMatch(/whole numbers/);
    expect(problem({ target: "0" })).toMatch(/more than zero/);
    expect(problem({ raised: "10" })).toMatch(/target too/);
  });
  it("counts how far it is, and never invents it", () => {
    expect([reached({ target: 200, raised: 50 }), reached({ target: 200, raised: 500 }), reached({ target: 200, raised: 0 }), reached({ target: 200, raised: null }), reached({ target: null, raised: 5 })]).toEqual([25, 100, 0, null, null]);
    expect(money(5_000_000, "UGX")).toBe("UGX 5,000,000");
  });
  it("opens once in a visit, and again only as often as staff chose", () => {
    const now = 10 * 86_400_000, seen = (days, mark = "a") => JSON.stringify({ mark, at: now - days * 86_400_000 });
    const may = (again, kept, visit = null) => mayShow({ mark: "a", again, kept, visit }, now);
    expect([may("once", null), may("visit", seen(0)), may("visit", seen(0), seen(0))]).toEqual([true, true, false]);
    expect([may("day", seen(0.5)), may("day", seen(1)), may("week", seen(6)), may("week", seen(7)), may("once", seen(9))]).toEqual([false, true, false, true, false]);
    expect([may("once", seen(0, "older")), may("visit", "broken {")]).toEqual([true, true]);
  });
  it("is new again when its words or target change, not when gifts come in", () => {
    const one = { text: "Books", details: "", link: "", target: 5, currency: "UGX" };
    expect(markOf({ ...one, raised: 1 })).toBe(markOf({ ...one, raised: 2 }));
    expect(markOf({ ...one, target: 6 })).not.toBe(markOf(one));
  });
  it("stays away from the page it leads to", () => {
    expect([leadsHere("/donate/?a=1", "/donate"), leadsHere("/", "/"), leadsHere("/donate", "/"), leadsHere("", "/")]).toEqual([true, true, false, false]);
  });
});
