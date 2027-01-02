import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/about", "/what-we-do", "/what-we-do/advocacy", "/get-started", "/donate", "/gallery", "/contact", "/testimonials", "/events", "/news", "/admin/login"];
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

test.describe.configure({ mode: "parallel" });

for (const width of [360, 768, 1440]) {
  for (const path of PAGES) {
    test(`${path} at ${width} is readable, fits and has no errors`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: "reduce" });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        const from = message.location().url;
        // What another company's server answers says nothing about our page.
        const theirs = message.text().startsWith("Failed to load resource") && /^https:/.test(from);
        if (message.type() === "error" && !theirs) errors.push(`${message.text()} ${from}`);
      });
      expect((await page.goto(path)).status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      // Staff choose the colours, and the theme editor warns them, so colours are not judged here.
      const { violations } = await new AxeBuilder({ page }).withTags(RULES).disableRules(["color-contrast"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
      await context.close();
    });
  }
}

for (const width of [360, 1280]) {
  test(`slides of the opening carousel are all the same size at ${width}`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto("/");
    const sizes = await page.locator(".b-carousel-slides .b-slide").evaluateAll((slides) => slides.map((s) => `${s.offsetWidth}x${s.offsetHeight}`));
    expect(new Set(sizes).size).toBe(1);
  });
}

test("the phone menu works with the keyboard", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  await page.goto("/contact");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the page" })).toBeFocused();
  const menu = page.locator("[aria-controls=site-menu]");
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#site-menu").getByRole("link", { name: "About", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("the cookie notice remembers the answer", async ({ page }) => {
  await page.goto("/contact");
  const notice = page.getByRole("region", { name: "Cookies" });
  await notice.getByRole("button", { name: "Decline" }).click();
  await expect(notice).toBeHidden();
  await page.reload();
  await expect(page.getByRole("button", { name: "Cookie choices" })).toBeVisible();
  await expect(notice).toBeHidden();
});

test("strangers are kept out, and every answer is protected", async ({ request }) => {
  for (const path of ["/admin", "/admin/media", "/admin/visitors", "/admin/staff"]) expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(307);
  expect((await request.get("/api/media")).status()).toBe(401);
  expect((await request.get("/api/inbox/export")).status()).toBe(401);
  expect((await request.get("/api/media/x/edit")).status()).toBe(401);
  expect((await request.get("/cutout/worker.mjs")).headers()["content-security-policy"]).toContain("wasm-unsafe-eval");
  for (const path of ["/api/media/upload", "/api/media/video", "/api/media/x/edit"]) expect([401, 403], path).toContain((await request.post(path, { data: {} })).status());
  expect((await request.post("/api/auth/sign-up/email", { data: {} })).status()).toBe(403);
  const { "content-security-policy": policy, "x-content-type-options": sniff, "x-powered-by": made } = (await request.get("/contact")).headers();
  expect(policy).not.toContain("unsafe-eval");
  expect(policy).toContain("object-src 'none'");
  expect([sniff, made]).toEqual(["nosniff", undefined]);
  expect((await request.get("/no-such-page")).status()).toBe(404);
});

test("pictures may be kept by the host for a while", async ({ page, request }) => {
  await page.goto("/about");
  const picture = await request.get(await page.locator("main img[src^='/media/']:not([src*='/cover/'])").first().getAttribute("src"));
  expect(picture.headers()["cache-control"]).toBe("public, max-age=1800, s-maxage=1800");
  expect(picture.headers()["content-security-policy"]).toBe("default-src 'none'; sandbox");
});

test("a YouTube video on Home starts by itself without sound, and can be paused", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto("/");
  test.skip(!(await page.locator(".b-slide [data-moving] .b-moving-link, .b-slide .b-moving").count()), "Home has no YouTube video now");
  const film = page.locator("iframe.b-moving");
  await expect(film).toHaveCount(1);
  expect(await film.getAttribute("src")).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/.*autoplay=1&mute=1/);
  await page.getByRole("button", { name: "Pause video" }).click();
  await expect(page.getByRole("button", { name: "Play video" })).toBeVisible();
  await page.getByRole("button", { name: "Play with sound" }).click();
  await expect(page.getByRole("button", { name: "Close video" })).toBeVisible();
});

// A tap, a resting mouse or a video that was played must never stop the carousel for good.
for (const [name, phone, act] of [
  ["with the mouse on it", false, (page) => page.mouse.move(640, 300)],
  ["after the Next button", false, async (page) => { await page.locator(".b-carousel-slides").getByRole("button", { name: "Next" }).click(); await page.mouse.move(640, 300); }],
  ["after a tap on a phone", true, (page) => page.touchscreen.tap(180, 300)],
  ["after a video with sound", false, async (page) => {
    const sound = page.getByRole("button", { name: "Play with sound" }).first();
    if (!(await sound.isVisible())) return;
    await sound.click();
    await page.getByRole("button", { name: "Close video" }).click();
    await page.mouse.move(640, 300);
  }],
]) {
  test(`the opening carousel keeps sliding ${name}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const page = await browser.newPage({ viewport: phone ? { width: 360, height: 740 } : { width: 1280, height: 800 }, hasTouch: phone, isMobile: phone });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const pause = page.locator(".b-carousel-slides").getByRole("button", { name: "Pause", exact: true });
    test.skip(!(await pause.waitFor({ timeout: 15_000 }).then(() => true, () => false)), "Staff have set it not to move by itself");
    await act(page);
    const at = () => page.locator(".b-carousel-slides .b-track").evaluate((el) => Math.round(el.scrollLeft / el.clientWidth));
    await page.waitForTimeout(1500);
    const before = await at();
    await expect.poll(at, { timeout: 65_000 }).not.toBe(before);
  });
}

test("no video starts by itself for people who asked for less movement", async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForTimeout(1500);
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("a campaign opens by itself, can be closed, and stays closed for the visit", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await page.goto("/contact", { waitUntil: "domcontentloaded" });
  test.skip(!(await page.locator("dialog.s-campaign").count()), "No campaign has a pop-up now");
  const open = page.locator("dialog.s-campaign[open]");
  await expect(open).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("dialog.s-campaign").withTags(RULES).disableRules(["color-contrast"]).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(open).toHaveCount(0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  await expect(open).toHaveCount(0);
});
