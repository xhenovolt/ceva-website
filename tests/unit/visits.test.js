import { describe, expect, it, vi } from "vitest";
import { readChoice } from "@/lib/visits/choice";
import { cleanPath, deviceOf, isLocal, robotName, sourceOf } from "@/lib/visits/who";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth/server", () => ({ getAuth: () => ({}) }));
const { dayAgo, fillSteps } = await import("@/lib/visits/store");
const { config } = await import("@/proxy");

const ANDROID = "Mozilla/5.0 (Linux; Android 13; TECNO KI5k) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/440.0]";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0";
const ROBOTS = {
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)": "Google", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)": "Bing",
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)": "Facebook link previews", "WhatsApp/2.23.20.0": "WhatsApp link previews", "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)": "ChatGPT",
  "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)": "Claude", "curl/8.4.0": "Other robots", "python-requests/2.31.0 something": "Other robots", "Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)": "TikTok", "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)": "Search ranking tools",
};

describe("telling people and robots apart", () => {
  it.each(Object.entries(ROBOTS))("%s is a robot", (agent, name) => expect(robotName(agent)).toBe(name));
  it.each([ANDROID, IPHONE, WINDOWS, "Mozilla/5.0 (Linux; Android 11; CUBOT NOTE 20) AppleWebKit/537.36 Chrome/118.0 Mobile Safari/537.36", "Opera/9.80 (Android; Opera Mini/36.2/191.249; U; en) Presto/2.12.423 Version/12.16"])("%s is a person", (agent) => expect(robotName(agent)).toBeNull());
  it("takes a browser that says nothing for a robot", () => expect([robotName(""), robotName(undefined)]).toEqual(["Other robots", "Other robots"]));
  it("sends the robots that matter through the counter, and no phone", () => {
    const shape = new RegExp(`^${config.matcher[1].has[0].value}$`);
    for (const agent of Object.keys(ROBOTS)) expect(shape.test(agent), agent).toBe(true);
    for (const agent of [ANDROID, IPHONE, WINDOWS]) expect(shape.test(agent)).toBe(false);
  });
});

it("sees the device and where people come from", () => {
  expect([ANDROID, IPHONE, WINDOWS, "Mozilla/5.0 (iPad; CPU OS 16_0)", "Mozilla/5.0 (Linux; Android 12; SM-X200) Safari/537.36"].map(deviceOf)).toEqual(["Phone", "Phone", "Computer", "Tablet", "Tablet"]);
  const from = (url, agent) => sourceOf(url, "cevacdo.org", agent);
  expect([from("https://www.google.co.ug/"), from("https://l.facebook.com/x?u=1"), from("https://www.example.org/private?name=x"), from("https://cevacdo.org/about"), from(""), from("", IPHONE)]).toEqual(["Google", "Facebook", "example.org", null, null, "Facebook"]);
});

it("keeps addresses of pages clean", () => {
  expect([cleanPath("/About/?name=Jane#x"), cleanPath("/"), cleanPath("/news/a-story")]).toEqual(["/about", "/", "/news/a-story"]);
  for (const bad of ["/admin", "/api/x", "about", "/<script>", null, "/media/1"]) expect(cleanPath(bad)).toBeNull();
  expect([isLocal("localhost:3000"), isLocal("192.168.1.5:3000"), isLocal("cevacdo.org")]).toEqual([true, true, false]);
});

it("reads the answer to the cookie question", () => {
  expect([readChoice("a=1; ceva_cookies=yes"), readChoice("ceva_cookies=no; b=2"), readChoice("xceva_cookies=yes"), readChoice("ceva_cookies=maybe"), readChoice("")]).toEqual(["yes", "no", null, null, null]);
});

it("draws every day, week and month, also the empty ones", () => {
  const now = Date.parse("2027-01-01T22:30:00Z"); // already 2 January in Uganda
  expect(dayAgo(0, now)).toBe("2027-01-02");
  const days = fillSteps([{ at: "2027-01-01", visitors: 3, views: 5 }], 7, "day", now);
  expect([days.length, days[0].at, days.at(-2).visitors, days.at(-1)]).toEqual([7, "2026-12-27", 3, { at: "2027-01-02", visitors: 0, views: 0 }]);
  expect(fillSteps([], 90, "week", now).at(-1).at).toBe("2026-12-28");
  expect(fillSteps([], 365, "month", now)).toHaveLength(13);
});
