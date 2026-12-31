import "server-only";
import sharp from "sharp";
import { UserError } from "../errors";

const IMAGE_FORMATS = new Set(["jpeg", "png", "webp", "avif", "gif"]);
const MAX_EDGE = 2400;
const LIMITS = { limitInputPixels: 60_000_000 };

/**
 * Checks what a file really is, ignoring its name and claimed type, and returns a
 * clean copy. Images are re-encoded, which drops GPS position and all other
 * metadata, along with anything hidden in the file.
 * @param {Buffer} input
 */
export async function processUpload(input) {
  if (input.subarray(0, 5).toString("latin1") === "%PDF-") {
    return { body: input, mimeType: "application/pdf", extension: "pdf", width: null, height: null };
  }
  let format;
  try {
    ({ format } = await sharp(input, LIMITS).metadata());
  } catch {
    format = null;
  }
  if (!IMAGE_FORMATS.has(format)) {
    throw new UserError("This file type is not allowed. Use a JPG, PNG or WebP picture, or a PDF.");
  }
  try {
    const { data, info } = await sharp(input, LIMITS)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    return { body: data, mimeType: "image/webp", extension: "webp", width: info.width, height: info.height };
  } catch {
    throw new UserError("This picture is damaged and could not be read.");
  }
}

/** The largest box of the wanted shape that fits, kept as close to the focal point as possible. */
export function cropBox({ width, height, focalX, focalY }, ratio) {
  const w = Math.min(width, Math.round(height * ratio));
  const h = Math.min(height, Math.round(width / ratio));
  const place = (size, box, focal) => Math.round(Math.min(Math.max(size * focal - box / 2, 0), size - box));
  return { left: place(width, w, focalX), top: place(height, h, focalY), width: w, height: h };
}

/** Makes a resized, optionally cropped, copy of a stored image. */
export function makeVariant(input, media, { width, ratio, format }) {
  let image = sharp(input, LIMITS);
  if (ratio) image = image.extract(cropBox(media, ratio));
  image = image.resize({ width, withoutEnlargement: true });
  if (format === "png") return image.png().toBuffer();
  // JPG has no see-through parts, so those become white.
  if (format === "jpg") return image.flatten({ background: "#ffffff" }).jpeg({ quality: 80 }).toBuffer();
  return image.webp({ quality: 76 }).toBuffer();
}
