import { describe, expect, it, vi } from "vitest";
import { GROUPS, MAKE, matchScreens } from "@/lib/admin/screens";
import { whatWaits } from "@/lib/admin/todo";
import { can } from "@/lib/permissions";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { likely } = await import("@/lib/admin/find");

const screens = GROUPS.flatMap((group) => group.links);
const labels = (typed) => matchScreens(screens, typed).map((s) => s.label);

describe("search", () => {
  it("finds screens by their name or by what they are for, names first", () => {
    expect(labels("colours")).toEqual(["Theme"]);
    expect(labels("PayPal")).toEqual(["Donations"]);
    expect(labels("map")[0]).toBe("Map");
    expect(labels("old addr")).toEqual(["Old addresses"]);
    expect(labels("")).toHaveLength(screens.length);
    expect(labels("zebra")).toEqual([]);
  });
  it("asks for a permission that exists on every screen and action", () => {
    for (const { needs } of [...screens, ...MAKE]) expect(can("SUPER_ADMIN", needs), needs).toBe(true);
    expect(MAKE.some((m) => can("VIEWER", m.needs))).toBe(false);
  });
  it("gives % and _ no special meaning", () => expect(likely("50%_\\")).toBe("%50\\%\\_\\\\%"));
});

describe("what waits for someone", () => {
  const now = Date.parse("2027-01-10T00:00:00Z");
  const until = (date) => whatWaits({ campaign: { on: true, until: date } }, now).map((t) => t.label);
  it("says nothing when nothing waits, or when this person may not act", () => {
    expect(whatWaits({ waiting: 0, changed: [], drafts: null, photos: 0, missing: [], campaign: null }, now)).toEqual([]);
  });
  it("puts messages first and opens a single page directly", () => {
    const list = whatWaits({ waiting: 1, changed: [{ title: "About", href: "/admin/pages/a/edit" }], drafts: ["A", "B", "C", "D"].map((title) => ({ title, href: title })), photos: 2 }, now);
    expect(list.map((t) => t.label)).toEqual(["Read 1 new message", "Publish changes to 1 page", "Check 2 photos", "Finish 4 drafts"]);
    expect([list[1].href, list[3].href, list[3].note]).toEqual(["/admin/pages/a/edit", "/admin/pages?show=draft", "A, B and 2 more"]);
  });
  it("warns in the last week of a campaign, and after it", () => {
    expect(until("2027-03-31T00:00:00Z")).toEqual([]);
    expect(until("2027-01-13T00:00:00Z")).toEqual(["The campaign ends in 3 days"]);
    expect(until("2027-01-10T05:00:00Z")).toEqual(["The campaign ends within a day"]);
    expect(until("2027-01-09T00:00:00Z")).toEqual(["The campaign is over"]);
  });
});
