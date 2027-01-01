/** Helpers for editing photos in the browser. Everything stays on this device until someone presses Save. */

export const MAX_SIDE = 2400;
/** The server takes at most 4.3 MB through the website. */
const MAX_FILE = 4_100_000;

export function makeCanvas(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  draw?.(context, canvas);
  return canvas;
}

export const pixels = (canvas) => canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
export const fromPixels = ({ data, width, height }) => makeCanvas(width, height, (c) => c.putImageData(new ImageData(data, width, height), 0, 0));

/** A copy at another size. Big steps are made in halves, which keeps lines smooth. */
export function resized(source, width, height) {
  let from = source;
  while (from.width > width * 2 && from.height > height * 2) { const half = from; from = makeCanvas(half.width / 2, half.height / 2, (c, { width: w, height: h }) => c.drawImage(half, 0, 0, w, h)); }
  return makeCanvas(width, height, (c, to) => c.drawImage(from, 0, 0, to.width, to.height));
}
/** The size that fits within `side`, never bigger than it is. */
export function within(source, side) {
  const by = Math.min(1, side / Math.max(source.width, source.height));
  return by === 1 ? source : resized(source, source.width * by, source.height * by);
}

export async function openPhoto(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message ?? "The photo could not be opened. Please try again.");
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = makeCanvas(bitmap.width, bitmap.height, (c) => c.drawImage(bitmap, 0, 0));
  bitmap.close();
  return { canvas, edited: response.headers.get("X-Photo-Edited") === "1", mayReplace: response.headers.get("X-Photo-Replace") === "1" };
}

function seeThrough(canvas) {
  const { data } = pixels(within(canvas, 400));
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/** The file to send: WebP where the browser can make it, otherwise JPG, or PNG when parts are see-through. */
export async function toFile(canvas) {
  const clear = seeThrough(canvas);
  const write = (source, type, quality) => new Promise((resolve) => source.toBlob(resolve, type, quality));
  for (let side = MAX_SIDE; side >= 800; side *= 0.8) {
    const source = within(canvas, side);
    for (const quality of [0.94, 0.88, 0.8]) {
      let blob = await write(source, "image/webp", quality);
      if (blob?.type !== "image/webp" && !clear) blob = await write(source, "image/jpeg", quality);
      if (blob && blob.size <= MAX_FILE) return blob;
      if (blob?.type === "image/png") break;
    }
  }
  throw new Error("This photo is too big to save. Make it smaller first.");
}

let helper, next = 0;
const waiting = new Map();

/** Runs one of the slow jobs. */
export function work(job, input) {
  if (!helper) {
    helper = new Worker(new URL("./retouch-worker.js", import.meta.url), { type: "module" });
    const stop = () => { for (const { reject } of waiting.values()) reject(new Error("This could not be done on this device. Please try again.")); waiting.clear(); helper?.terminate(); helper = null; };
    helper.onerror = stop;
    helper.onmessage = ({ data: { id, result, problem } }) => {
      const asked = waiting.get(id);
      waiting.delete(id);
      if (problem) asked?.reject(new Error("This did not work. Please try again.")); else asked?.resolve(result);
    };
  }
  return new Promise((resolve, reject) => { waiting.set(++next, { resolve, reject }); helper.postMessage({ id: next, job, input }); });
}

let finder;
/** Works out which part of a photo is the subject. `onPart` hears how much of the model has arrived.  */
export async function findSubject(canvas, onPart) {
  finder ??= new Worker("/cutout/worker.mjs", { type: "module" });
  const bitmap = await createImageBitmap(within(canvas, 1024));
  const found = await new Promise((resolve, reject) => {
    const fail = (why) => { console.warn("Background removal:", why); finder?.terminate(); finder = null; reject(new Error("The background could not be removed on this device. Check your connection and try again, or paint it away with the brush.")); };
    finder.onerror = (event) => fail(event.message);
    finder.onmessage = ({ data }) => { if (data.problem) fail(data.problem); else if (data.matte) resolve(data); else onPart?.(data.part); };
    finder.postMessage({ bitmap }, [bitmap]);
  });
  const middle = within(canvas, 1200);
  const { data } = await work("matte", { image: pixels(middle), small: found.matte, width: found.width, height: found.height });
  return matteCanvas({ data, width: middle.width, height: middle.height }, canvas.width, canvas.height);
}

/** A matte as a canvas: how solid each dot is says how much of it is subject. Brushes can then draw on it. */
export function matteCanvas({ data, width, height }, toWidth, toHeight) {
  const dots = new Uint8ClampedArray(width * height * 4);
  for (let p = 0; p < data.length; p++) dots[p * 4 + 3] = data[p];
  return resized(fromPixels({ data: dots, width, height }), toWidth, toHeight);
}
export function solidOf(canvas) {
  const { data } = pixels(canvas), out = new Uint8ClampedArray(data.length / 4);
  for (let p = 0; p < out.length; p++) out[p] = data[p * 4 + 3];
  return out;
}
