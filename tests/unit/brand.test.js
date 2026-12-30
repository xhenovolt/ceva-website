import { describe, expect, it } from "vitest";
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
