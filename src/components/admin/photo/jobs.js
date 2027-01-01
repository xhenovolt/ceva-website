import { fromPixels, makeCanvas, MAX_SIDE, pixels, resized, solidOf, within, work } from "@/lib/media/canvas";
import { boxOf, NO_TONES } from "@/lib/media/retouch";

/** What each tool does to the whole photo. Every job gets a canvas and gives a new one, so that each step can be undone. */

export const SHAPES = { free: ["Free", null], same: ["As it is", "same"], square: ["Square", 1], wide: ["Wide 16:9", 16 / 9], photo: ["Photo 4:3", 4 / 3], tall: ["Tall 3:4", 3 / 4], phone: ["Phone 9:16", 9 / 16], banner: ["Banner 3:1", 3] };
export const shapeOf = (key, photo) => (SHAPES[key][1] === "same" ? photo.width / photo.height : SHAPES[key][1]);

/** The biggest frame of a shape that fits, in the middle. */
export function frameFor(photo, ratio) {
  const width = ratio ? Math.min(photo.width, photo.height * ratio) : photo.width, height = ratio ? width / ratio : photo.height;
  return { x: (photo.width - width) / 2, y: (photo.height - height) / 2, width, height };
}

export const turned = (photo, way) => makeCanvas(photo.height, photo.width, (c, to) => { c.translate(to.width / 2, to.height / 2); c.rotate((way * Math.PI) / 2); c.drawImage(photo, -photo.width / 2, -photo.height / 2); });
export const mirrored = (photo, down) => makeCanvas(photo.width, photo.height, (c) => { c.translate(down ? 0 : photo.width, down ? photo.height : 0); c.scale(down ? 1 : -1, down ? -1 : 1); c.drawImage(photo, 0, 0); });

export function cropped(photo, { crop, angle = 0 }) {
  const a = (angle * Math.PI) / 180, by = Math.cos(Math.abs(a)) + Math.sin(Math.abs(a)) * Math.max(photo.width / photo.height, photo.height / photo.width);
  return makeCanvas(crop.width, crop.height, (c) => {
    c.translate(photo.width / 2 - crop.x, photo.height / 2 - crop.y);
    c.rotate(a);
    c.scale(by, by);
    c.drawImage(photo, -photo.width / 2, -photo.height / 2);
  });
}

export const toned = async (photo, settings) => fromPixels(await work("tune", { image: pixels(photo), settings }));
export const isToned = (settings) => Object.values(settings ?? {}).some(Boolean);

/** Bigger or smaller. After making it bigger, lines are made a little crisper, because stretching softens them. */
export async function sized(photo, side) {
  const by = Math.min(MAX_SIDE, side) / Math.max(photo.width, photo.height);
  const next = resized(photo, photo.width * by, photo.height * by);
  return by > 1.05 ? toned(next, { ...NO_TONES, sharpness: 28 }) : next;
}

/** Adds room around the photo until it has the wanted shape, so that nothing has to be cut off. */
export function roomier(photo, { ratio, margin = 0, fill, colour }) {
  const now = photo.width / photo.height, edge = (Math.max(photo.width, photo.height) * margin) / 100;
  let width = photo.width + edge * 2, height = photo.height + edge * 2;
  if (ratio && ratio > now) width = Math.max(width, height * ratio); else if (ratio) height = Math.max(height, width / ratio);
  if (ratio) { if (width / height > ratio) height = width / ratio; else width = height * ratio; }
  const by = Math.min(1, MAX_SIDE / Math.max(width, height));
  return makeCanvas(width * by, height * by, (c, to) => {
    if (fill === "colour") { c.fillStyle = colour; c.fillRect(0, 0, to.width, to.height); }
    if (fill === "blur") {
      // Made very small and then big again, which blurs it in every browser.
      const cover = Math.max(to.width / photo.width, to.height / photo.height) * 1.1;
      let soft = resized(photo, Math.max(8, photo.width / (Math.max(photo.width, photo.height) / 24)), Math.max(8, photo.height / (Math.max(photo.width, photo.height) / 24)));
      for (let n = 0; n < 4; n++) soft = resized(soft, soft.width * 2, soft.height * 2);
      c.drawImage(soft, (to.width - photo.width * cover) / 2, (to.height - photo.height * cover) / 2, photo.width * cover, photo.height * cover);
      c.fillStyle = "rgba(0,0,0,0.12)";
      c.fillRect(0, 0, to.width, to.height);
    }
    c.drawImage(photo, (to.width - photo.width * by) / 2, (to.height - photo.height * by) / 2, photo.width * by, photo.height * by);
  });
}

/** Repairs or hides what was painted on `strokes`. Only the part around it is worked on, which keeps this quick. */
export async function repaired(photo, strokes, job) {
  const small = within(strokes, 600), found = boxOf(solidOf(small), small.width, small.height);
  if (!found) return null;
  const up = photo.width / small.width;
  const w = (found.right - found.left + 1) * up, h = (found.bottom - found.top + 1) * up, far = Math.max(w, h) * 2 + 60;
  const x = Math.max(0, Math.floor(found.left * up - far)), y = Math.max(0, Math.floor(found.top * up - far));
  const width = Math.min(photo.width, Math.ceil(found.right * up + far)) - x, height = Math.min(photo.height, Math.ceil(found.bottom * up + far)) - y;
  const by = Math.min(1, 360 / Math.max(w, h));
  const part = (source) => makeCanvas(width * by, height * by, (c, to) => c.drawImage(source, x, y, width, height, 0, 0, to.width, to.height));
  const done = fromPixels(await work(job, { image: pixels(part(photo)), mask: solidOf(part(strokes)) }));
  const patch = makeCanvas(width, height, (c) => {
    if (job === "hide") { c.imageSmoothingEnabled = false; c.drawImage(done, 0, 0, width, height); return; }
    c.drawImage(strokes, x, y, width, height, 0, 0, width, height);
    c.globalCompositeOperation = "source-in";
    c.drawImage(done, 0, 0, width, height);
  });
  return makeCanvas(photo.width, photo.height, (c) => { c.drawImage(photo, 0, 0); c.drawImage(patch, x, y); });
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const withBackdrop = async (photo, matte, { kind, colour, amount }) => fromPixels(await work("backdrop", { image: pixels(photo), matte: solidOf(matte), how: { kind, colour: rgb(colour), amount } }));

/** Cuts away the empty edges that are left when a background is gone. */
export function trimmed(photo) {
  const small = within(photo, 800), box = boxOf(solidOf(small), small.width, small.height, 8);
  if (!box) return photo;
  const up = photo.width / small.width, x = Math.max(0, (box.left - 2) * up), y = Math.max(0, (box.top - 2) * up);
  return cropped(photo, { crop: { x, y, width: Math.min(photo.width, (box.right + 3) * up) - x, height: Math.min(photo.height, (box.bottom + 3) * up) - y } });
}
