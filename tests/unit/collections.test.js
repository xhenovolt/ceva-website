import { expect, it, vi } from "vitest";
import { COLLECTIONS, pickEntries, readEntryPath, showWhen, slugify } from "@/lib/collections";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {} }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { parseEntry } = await import("@/lib/entries");
const { valueProblems } = await import("@/lib/blocks/data");

it("makes and reads addresses", () => {
  expect(slugify("  Women’s Día: savings & loans! ")).toBe("womens-dia-savings-loans");
  expect(slugify("…")).toBe("entry");
  expect(readEntryPath("/news/a-b")).toEqual({ type: "news", slug: "a-b" });
  for (const path of ["/news", "/about/a", "/news/a/b", "/partner/ann"]) expect(readEntryPath(path)).toBeNull();
});

it("shows dates as Uganda's clock does", () => {
  expect(showWhen("2027-01-05")).toBe("5 January 2027");
  expect(showWhen("2027-01-05T23:30")).toBe("5 January 2027, 23:30");
});

it("cleans text and refuses dates that do not exist", () => {
  expect(parseEntry("news", { body: "<p>Hi<script>x</script></p>" }).body).toBe("<p>Hi</p>");
  expect(() => parseEntry("news", { date: "2027-02-31" })).toThrow();
  expect(() => parseEntry("event", { starts: "2027-01-05" })).toThrow();
  expect(() => parseEntry("nothing", {})).toThrow(/does not exist/);
});

it("does not let a story go live without agreement", () => {
  const story = (agreed) => valueProblems(parseEntry("story", { person: "Ann", summary: "S", body: "<p>B</p>", agreed }), COLLECTIONS.story.fields, new Map());
  expect(story("no")).toEqual(["The person must agree first, and CEVA must have that on file."]);
  expect(story("yes")).toEqual([]);
});

it("drops roles after their last day, and keeps people in the chosen order", () => {
  const pick = (props, cards) => pickEntries({ order: "usual", limit: "6", people: "all", ...props }, { now: "2027-01-10T12:00", lists: { [props.type]: cards } }, new Map()).map((c) => c.title);
  expect(pick({ type: "role" }, [{ title: "Open" }, { title: "Closed", until: "2027-01-09T23:59" }, { title: "Today", until: "2027-01-10T23:59" }])).toEqual(["Today", "Open"]);
  const people = [{ title: "B", order: 2, group: "team" }, { title: "A", order: 10, group: "board" }];
  expect(pick({ type: "team" }, people)).toEqual(["B", "A"]);
  expect(pick({ type: "team", people: "board" }, people)).toEqual(["A"]);
});
