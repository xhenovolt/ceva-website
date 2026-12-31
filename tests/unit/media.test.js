import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { isPublic, whyPrivate } from "@/lib/media/rules";

vi.mock("server-only", () => ({}));
const { cropBox, makeVariant, processUpload } = await import("@/lib/media/process");

const picture = (o) => ({ mimeType: "image/webp", alt: "A meeting", consent: "CONFIRMED", deletedAt: null, ...o });
const jpeg = (w = 1000, h = 600) => sharp({ create: { width: w, height: h, channels: 3, background: "#1060b0" } }).jpeg();

describe("what visitors may see", () => {
  it("hides anything without consent, a description, or that is in the trash", () => {
    expect(isPublic(picture())).toBe(true);
    expect(isPublic(picture({ consent: "NOT_NEEDED" }))).toBe(true);
    for (const change of [{ consent: "UNCONFIRMED" }, { consent: "REFUSED" }, { alt: "  " }, { deletedAt: new Date() }]) {
      expect(isPublic(picture(change))).toBe(false);
      expect(whyPrivate(picture(change))).toBeTruthy();
    }
    expect(isPublic(null)).toBe(false);
  });
});

describe("uploads", () => {
  it("removes GPS and other metadata", async () => {
    const input = await jpeg().withExif({ IFD0: { Artist: "Someone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "0/1 36/1 0/1" } }).toBuffer();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await processUpload(input);
    expect((await sharp(out.body).metadata()).exif).toBeUndefined();
    expect(out).toMatchObject({ mimeType: "image/webp", width: 1000, height: 600 });
  });
  it("shrinks very large pictures", async () => {
    expect(await processUpload(await jpeg(4000, 2000).toBuffer())).toMatchObject({ width: 2400, height: 1200 });
  });
  it.each([
    ["SVG", '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>'],
    ["HTML", "<html><script>alert(1)</script></html>"],
    ["plain text", "hello"],
  ])("refuses %s", async (_name, content) => {
    await expect(processUpload(Buffer.from(content))).rejects.toThrow(/not allowed/);
  });
  it("accepts a PDF", async () => {
    expect((await processUpload(Buffer.from("%PDF-1.7\n"))).mimeType).toBe("application/pdf");
  });
});

describe("cropping", () => {
  it("keeps the focal point in view and stays inside the picture", () => {
    expect(cropBox({ width: 1000, height: 500, focalX: 1, focalY: 0.5 }, 1)).toEqual({ left: 500, top: 0, width: 500, height: 500 });
    expect(cropBox({ width: 1000, height: 500, focalX: 0.5, focalY: 0 }, 1).left).toBe(250);
    expect(cropBox({ width: 500, height: 1000, focalX: 0, focalY: 0 }, 16 / 9)).toEqual({ left: 0, top: 0, width: 500, height: 281 });
  });
  it("makes the requested size", async () => {
    const [jpg, png] = await Promise.all(["jpg", "png"].map(async (format) => makeVariant(await jpeg().toBuffer(), { width: 1000, height: 600, focalX: 0.5, focalY: 0.5 }, { width: 1280, ratio: 1200 / 630, format })));
    expect([jpg[0], png[1]]).toEqual([0xff, 0x50]);
    const out = await makeVariant(await jpeg().toBuffer(), { width: 1000, height: 600, focalX: 0.5, focalY: 0.5 }, { width: 320, ratio: 1 });
    expect(await sharp(out).metadata()).toMatchObject({ width: 320, height: 320, format: "webp" });
  });
});
