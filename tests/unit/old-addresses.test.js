import { expect, it } from "vitest";
import { leadOldAddress, OLD_ADDRESSES } from "@/lib/old-addresses";

const site = (live) => async (path) => live[path] ?? null;
const page = { data: {} };

it("sends old addresses to the live page for good, and to a stand-in only for now", async () => {
  const live = site({ "/": page, "/about": page, "/get-started": page });
  expect(await leadOldAddress("/index.html", live)).toEqual({ redirect: "/", permanent: true });
  expect(await leadOldAddress("/aboutus.html", live)).toEqual({ redirect: "/about", permanent: true });
  expect(await leadOldAddress("/donate.html", live)).toEqual({ redirect: "/get-started", permanent: false });
  expect(await leadOldAddress("/donate.html", site({ "/donate": page }))).toEqual({ redirect: "/donate", permanent: true });
  expect(await leadOldAddress("/CEVA_Profile_Upload.pdf", live)).toEqual({ redirect: "/about", permanent: false });
});

it("goes straight to a page that has since moved", async () => {
  expect(await leadOldAddress("/about_us.html", site({ "/about": { redirect: "/who-we-are", permanent: true } }))).toEqual({ redirect: "/who-we-are", permanent: true });
});

it("always leads somewhere, and leaves other addresses alone", async () => {
  for (const old of OLD_ADDRESSES) expect(await leadOldAddress(old, site({}))).toEqual({ redirect: "/", permanent: false });
  for (const other of ["/other.html", "/about", "/constructor"]) expect(await leadOldAddress(other, site({}))).toBeNull();
});
