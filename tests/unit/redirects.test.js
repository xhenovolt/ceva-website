import { describe, expect, it } from "vitest";
import { resolveMenus } from "@/lib/menu";
import { readFrom, readTo } from "@/lib/redirect-rules";

describe("addresses staff type for a redirect", () => {
  it.each([
    ["/Old-Page.html", "/old-page.html"], ["open-day", "/open-day"], [" /a/b/ ", "/a/b"],
    ["https://www.cevacdo.org/Old.html", "/old.html"], ["cevacdo.org/x", "/x"],
  ])("reads %s", (typed, path) => expect(readFrom(typed)).toBe(path));
  it.each(["/", "https://cevacdo.org", "/admin", "/admin/pages", "/API/health", "/media/x", "/robots.txt", "https://other.org/x", "https://cevacdo.org.evil.com/x", "//evil.com", "/a b", "/a/../b", "/a//b", "/x?id=1", "/x#y"])(
    "refuses %s as an old address", (typed) => expect(() => readFrom(typed)).toThrow());
  it.each([["/about/", "/about"], ["https://www.cevacdo.org/", "/"], ["https://example.org/give", "https://example.org/give"]])("leads to %s", (typed, to) => expect(readTo(typed)).toBe(to));
  it.each(["http://example.org", "javascript:alert(1)", "//evil.com", "data:text/html,x", "https://a:b@example.org", "/about#team"])("refuses %s as a new address", (typed) => expect(() => readTo(typed)).toThrow());
});

it("keeps a menu link whose page now leads to another website", () => {
  const header = { items: [{ label: "Give", page: null, href: "/give" }], button: null };
  expect(resolveMenus({ header, footer: { items: [] } }, [{ id: "1", path: "/about" }], [{ from: "/give", to: "https://example.org/" }]).links).toEqual([{ label: "Give", href: "https://example.org/" }]);
});
