/** Reads a video on the device of the person who uploads it: its size, and a still that visitors see while it loads. */

const EDGE = 1280;
const DARK = 40; // Out of 255. Many videos open on black.

const until = (film, event) => new Promise((resolve, reject) => {
  film.addEventListener(event, resolve, { once: true });
  film.addEventListener("error", reject, { once: true });
});

/** How light a picture is on average, from 0 to 255. */
function lightness(canvas) {
  const small = document.createElement("canvas");
  small.width = small.height = 16;
  const pen = small.getContext("2d");
  pen.drawImage(canvas, 0, 0, 16, 16);
  const { data } = pen.getImageData(0, 0, 16, 16);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
  return sum / 256;
}

/** The first of a few early moments that is not dark, or else the lightest of them. Null when this device cannot draw the video. */
async function still(film) {
  const length = Number.isFinite(film.duration) ? film.duration : 0;
  const scale = Math.min(1, EDGE / Math.max(film.videoWidth, film.videoHeight));
  let best = null;
  for (const at of [Math.min(0.5, length / 2), length * 0.1, length * 0.25, length * 0.5]) {
    const there = until(film, "seeked");
    film.currentTime = at;
    await there;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(film.videoWidth * scale);
    canvas.height = Math.round(film.videoHeight * scale);
    canvas.getContext("2d").drawImage(film, 0, 0, canvas.width, canvas.height);
    const light = lightness(canvas);
    if (!best || light > best.light) best = { canvas, light };
    if (light >= DARK) break;
  }
  return best.canvas.toDataURL("image/jpeg", 0.85);
}

/** `{ width, height, cover }`. Anything this device cannot tell within 20 seconds is null, and the upload goes on without it. */
export async function readFilm(file) {
  const film = document.createElement("video"), url = URL.createObjectURL(file);
  const found = { width: null, height: null, cover: null };
  let timer;
  const read = async () => {
    film.muted = film.playsInline = true;
    film.preload = "auto";
    const ready = until(film, "loadeddata");
    film.onloadedmetadata = () => { found.width = film.videoWidth || null; found.height = film.videoHeight || null; };
    film.src = url;
    film.load(); // iPhones wait for a press otherwise.
    await ready;
    if (film.videoWidth) found.cover = await still(film);
  };
  await Promise.race([read().catch(() => {}), new Promise((resolve) => { timer = setTimeout(resolve, 20_000); })]);
  clearTimeout(timer);
  film.removeAttribute("src");
  URL.revokeObjectURL(url);
  return { ...found };
}
