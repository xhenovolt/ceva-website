/**
 * The sums behind the photo editor's own tools. They work on plain pixels, { data, width, height }
 * with four bytes for each, so they run in any browser and can be tested without one. Nothing here leaves the device.
 */

const byte = (n) => (n < 0 ? 0 : n > 255 ? 255 : n);
const light = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];

export const copyOf = ({ data, width, height }) => ({ data: new Uint8ClampedArray(data), width, height });

/** Softens one channel of numbers with a box of `radius`, sideways and then downwards. Done three times it looks like a real blur. */
export function soften(input, width, height, radius, times = 3) {
  const r = Math.max(1, Math.round(radius));
  let from = Float32Array.from(input), to = new Float32Array(input.length);
  const pass = (count, size, step, next) => {
    for (let line = 0; line < count; line++) {
      const start = line * next;
      let sum = from[start] * (r + 1);
      for (let i = 1; i <= r; i++) sum += from[start + Math.min(i, size - 1) * step];
      for (let i = 0; i < size; i++) {
        to[start + i * step] = sum / (2 * r + 1);
        sum += from[start + Math.min(i + r + 1, size - 1) * step] - from[start + Math.max(i - r, 0) * step];
      }
    }
    [from, to] = [to, from];
  };
  for (let t = 0; t < times; t++) { pass(height, width, 1, width); pass(width, height, width, 1); }
  return from;
}

export const TONES = {
  exposure: ["Light", -100, 100], contrast: ["Contrast", -100, 100], shadows: ["Brighten dark parts", 0, 100], highlights: ["Calm bright parts", 0, 100],
  colour: ["Colour strength", -100, 100], warmth: ["Warmth", -100, 100], clarity: ["Structure", 0, 100], sharpness: ["Sharpness", 0, 100], vignette: ["Dark corners", 0, 100], fade: ["Faded look", 0, 100],
};
export const NO_TONES = Object.fromEntries(Object.keys(TONES).map((name) => [name, 0]));

/** Applies the light, colour and detail sliders together. */
export function tune(image, settings) {
  const s = { ...NO_TONES, ...settings };
  const { width, height } = image;
  const source = image.data, out = new Uint8ClampedArray(source.length);
  const count = width * height;
  const glow = new Float32Array(count);
  for (let p = 0; p < count; p++) glow[p] = light(source, p * 4);
  const long = Math.max(width, height);
  const around = s.shadows || s.highlights || s.clarity ? soften(glow, width, height, long / 60) : null;
  const near = s.sharpness ? soften(glow, width, height, Math.max(1, long / 1400), 2) : null;
  const gain = 2 ** (s.exposure / 70), slope = s.contrast >= 0 ? 1 + s.contrast / 90 : 1 + s.contrast / 160;
  const strength = 1 + s.colour / 100, warm = s.warmth * 0.32, fade = s.fade * 0.55;
  for (let y = 0; y < height; y++) {
    const fy = (y / height - 0.5) * 2;
    for (let x = 0; x < width; x++) {
      const p = y * width + x, i = p * 4;
      let lift = 0;
      if (around) {
        const at = around[p] / 255;
        lift += s.shadows * 0.9 * (1 - at) ** 3 - s.highlights * 0.8 * at ** 3 + (s.clarity / 110) * (glow[p] - around[p]);
      }
      if (near) lift += (s.sharpness / 45) * (glow[p] - near[p]);
      const fx = (x / width - 0.5) * 2;
      const corner = s.vignette ? 1 - (s.vignette / 130) * Math.min(1, Math.max(0, (fx * fx + fy * fy - 0.45) / 1.4)) : 1;
      const r = ((source[i] + lift) * gain - 128) * slope + 128 + warm, g = ((source[i + 1] + lift) * gain - 128) * slope + 128 + warm * 0.15, b = ((source[i + 2] + lift) * gain - 128) * slope + 128 - warm;
      const grey = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const end = (n) => byte((grey + (n - grey) * strength) * corner) * (1 - fade / 200) + fade * 0.7;
      out[i] = end(r); out[i + 1] = end(g); out[i + 2] = end(b); out[i + 3] = source[i + 3];
    }
  }
  return { data: out, width, height };
}

/** Looks at the photo and suggests slider settings: how dark, how flat and how grey it is. */
export function suggest({ data }) {
  const bars = new Uint32Array(256);
  let n = 0, colour = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    bars[Math.round(light(data, i))]++; n++;
    colour += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
  }
  if (!n) return { ...NO_TONES };
  const at = (part) => { let sum = 0; for (let v = 0; v < 256; v++) { sum += bars[v]; if (sum >= n * part) return v; } return 255; };
  const [low, middle, high] = [at(0.02), at(0.5), at(0.98)];
  const keep = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
  return {
    ...NO_TONES,
    exposure: keep((118 - middle) * 0.35, -20, 35), contrast: keep((225 - (high - low)) * 0.3, 0, 30),
    shadows: keep((70 - at(0.2)) * 0.5, 0, 35), highlights: keep((at(0.9) - 215) * 0.9, 0, 35),
    colour: keep((62 - colour / n) * 0.4, 0, 22), clarity: 8, sharpness: 12,
  };
}

/** The smallest box around what was painted, in whole pixels. `mask` holds 0 to 255 for each pixel. Null when nothing was. */
export function boxOf(mask, width, height, over = 20) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (mask[y * width + x] > over) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
  return right < 0 ? null : { left, top, right, bottom };
}

/**
 * Takes away what was painted over. It looks for the nearby piece whose edge fits best, puts it there,
 * and then evens out the colours, so that no edge shows. Made for spots, litter, wires and dates on photos.
 */
export function heal(image, mask) {
  const { width, height } = image;
  const box = boxOf(mask, width, height);
  if (!box) return image;
  const out = copyOf(image), d = image.data;
  const w = box.right - box.left + 1, h = box.bottom - box.top + 1;
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] > 20;
  // The ring just outside the painted part is what a new piece has to fit.
  const ring = [], painted = [];
  const reach = Math.max(2, Math.round(Math.min(w, h) / 12));
  for (let y = box.top - reach; y <= box.bottom + reach; y++) for (let x = box.left - reach; x <= box.right + reach; x++) {
    if (x < 0 || y < 0 || x >= width || y >= height) continue;
    if (inside(x, y)) { painted.push([x, y]); continue; }
    if (inside(x - reach, y) || inside(x + reach, y) || inside(x, y - reach) || inside(x, y + reach)) ring.push([x, y]);
  }
  if (!ring.length) return image;
  const some = (list, max) => { const step = Math.max(1, Math.floor(list.length / max)); return list.filter((_, i) => i % step === 0); };
  const check = some(ring, 260), body = some(painted, 120);
  let best = null;
  const attempt = (dx, dy) => {
    if (box.left + dx < 0 || box.top + dy < 0 || box.right + dx >= width || box.bottom + dy >= height) return;
    if (body.some(([x, y]) => inside(x + dx, y + dy))) return;
    let cost = 0;
    for (const [x, y] of check) {
      const sx = x + dx, sy = y + dy;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height || inside(sx, sy)) { cost += 20_000; continue; }
      const a = (y * width + x) * 4, b = (sy * width + sx) * 4;
      cost += (d[a] - d[b]) ** 2 + (d[a + 1] - d[b + 1]) ** 2 + (d[a + 2] - d[b + 2]) ** 2;
      if (best && cost >= best.cost) return;
    }
    // Close by is better when two pieces fit equally well.
    cost += Math.hypot(dx, dy) * 2;
    if (!best || cost < best.cost) best = { dx, dy, cost };
  };
  const far = Math.max(w, h) * 3 + 40, step = Math.max(2, Math.round(Math.max(w, h) / 10));
  for (let dy = -far; dy <= far; dy += step) for (let dx = -far; dx <= far; dx += step) attempt(dx, dy);
  if (best) { const { dx, dy } = best; for (let y = -step; y <= step; y++) for (let x = -step; x <= step; x++) attempt(dx + x, dy + y); }
  const { dx, dy } = best ?? { dx: 0, dy: 0 };

  // How much the colours differ at the edge, spread smoothly over the inside.
  const gw = w + 2, gh = h + 2;
  for (let c = 0; c < 3; c++) {
    const gap = new Float32Array(gw * gh), open = new Uint8Array(gw * gh);
    let sum = 0, known = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const px = box.left + x - 1, py = box.top + y - 1, g = y * gw + x;
      if (inside(px, py)) { open[g] = 1; continue; }
      const ax = Math.min(width - 1, Math.max(0, px)), ay = Math.min(height - 1, Math.max(0, py));
      const sx = Math.min(width - 1, Math.max(0, ax + dx)), sy = Math.min(height - 1, Math.max(0, ay + dy));
      gap[g] = best ? d[(ay * width + ax) * 4 + c] - d[(sy * width + sx) * 4 + c] : d[(ay * width + ax) * 4 + c];
      sum += gap[g]; known++;
    }
    for (let g = 0; g < gap.length; g++) if (open[g]) gap[g] = sum / Math.max(1, known);
    const rounds = Math.min(600, 40 + Math.max(w, h) * 3);
    for (let r = 0; r < rounds; r++) for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const g = y * gw + x;
      if (open[g]) gap[g] += 1.7 * ((gap[g - 1] + gap[g + 1] + gap[g - gw] + gap[g + gw]) / 4 - gap[g]);
    }
    for (const [x, y] of painted) {
      const g = (y - box.top + 1) * gw + (x - box.left + 1);
      out.data[(y * width + x) * 4 + c] = byte((best ? d[((y + dy) * width + x + dx) * 4 + c] : 0) + gap[g]);
    }
  }
  return out;
}

/** Hides what was painted over, such as a face, under big squares. The squares hold no detail that could be brought back. */
export function hide(image, mask) {
  const { width, height } = image, out = copyOf(image);
  const box = boxOf(mask, width, height);
  if (!box) return image;
  const size = Math.max(6, Math.round(Math.max(box.right - box.left, box.bottom - box.top) / 7));
  for (let y = box.top; y <= box.bottom; y += size) for (let x = box.left; x <= box.right; x += size) {
    const sum = [0, 0, 0];
    let n = 0, touched = false;
    for (let v = y; v < Math.min(height, y + size); v++) for (let u = x; u < Math.min(width, x + size); u++) {
      const i = (v * width + u) * 4;
      for (let c = 0; c < 3; c++) sum[c] += image.data[i + c];
      n++;
      touched ||= mask[v * width + u] > 20;
    }
    if (!touched) continue;
    for (let v = y; v < Math.min(height, y + size); v++) for (let u = x; u < Math.min(width, x + size); u++) for (let c = 0; c < 3; c++) out.data[(v * width + u) * 4 + c] = sum[c] / n;
  }
  return out;
}

/** What can take the place of a background. */
export const BACKDROPS = { clear: "See-through", blur: "Blurred", white: "White", colour: "One colour", grey: "Black and white" };

/**
 * Keeps the subject and changes the rest. `matte` says for each pixel how much of it is subject, from 0 to 255.
 * @param {{ kind: keyof BACKDROPS, colour?: number[], amount?: number }} how
 */
export function setBackdrop(image, matte, { kind, colour = [255, 255, 255], amount = 50 }) {
  const { width, height, data } = image, out = copyOf(image);
  const fill = kind === "white" ? [255, 255, 255] : colour;
  let soft = null;
  if (kind === "blur") {
    // The subject is left out of the blur, so that its colours do not shine around it.
    const share = new Float32Array(width * height), radius = Math.max(2, (Math.max(width, height) * amount) / 2500);
    for (let p = 0; p < share.length; p++) share[p] = 1 - matte[p] / 255 + 0.002;
    const weight = soften(share, width, height, radius);
    soft = [0, 1, 2].map((c) => { const part = new Float32Array(share.length); for (let p = 0; p < part.length; p++) part[p] = data[p * 4 + c] * share[p]; const s = soften(part, width, height, radius); for (let p = 0; p < s.length; p++) s[p] /= weight[p]; return s; });
  }
  for (let p = 0; p < width * height; p++) {
    const i = p * 4, m = matte[p] / 255;
    if (kind === "clear") { out.data[i + 3] = data[i + 3] * m; continue; }
    const grey = kind === "grey" ? light(data, i) : 0;
    const under = data[i + 3] / 255;
    for (let c = 0; c < 3; c++) {
      const back = soft ? soft[c][p] : kind === "grey" ? grey : fill[c];
      out.data[i + c] = data[i + c] * m * under + back * (1 - m * under);
    }
    if (!soft && kind !== "grey") out.data[i + 3] = 255;
  }
  return out;
}

/** Turns the small answer of the cut-out model into a matte of full size, with a cleaner edge. */
export function toMatte(small, sw, sh, width, height) {
  let low = Infinity, high = -Infinity;
  for (const v of small) { if (v < low) low = v; if (v > high) high = v; }
  const range = high - low || 1, out = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    const fy = Math.min(sh - 1, Math.max(0, ((y + 0.5) * sh) / height - 0.5)), y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.min(sw - 1, Math.max(0, ((x + 0.5) * sw) / width - 0.5)), x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      const v = (small[y0 * sw + x0] * (1 - tx) + small[y0 * sw + x1] * tx) * (1 - ty) + (small[y1 * sw + x0] * (1 - tx) + small[y1 * sw + x1] * tx) * ty;
      out[y * width + x] = (((v - low) / range - 0.1) / 0.8) * 255;
    }
  }
  return out;
}

/** Pulls the edge of a matte towards the edges in the photo itself (a guided filter). */
export function refine({ data, width, height }, matte) {
  const count = width * height, radius = Math.max(2, Math.max(width, height) / 150), calm = 0.0004;
  const mean = (list) => soften(list, width, height, radius, 1);
  const guide = new Float32Array(count), part = new Float32Array(count), both = new Float32Array(count), square = new Float32Array(count);
  for (let p = 0; p < count; p++) { guide[p] = light(data, p * 4) / 255; part[p] = matte[p] / 255; both[p] = guide[p] * part[p]; square[p] = guide[p] * guide[p]; }
  const mg = mean(guide), mp = mean(part), mb = mean(both), ms = mean(square);
  const a = new Float32Array(count), b = new Float32Array(count);
  for (let p = 0; p < count; p++) { a[p] = (mb[p] - mg[p] * mp[p]) / (ms[p] - mg[p] * mg[p] + calm); b[p] = mp[p] - a[p] * mg[p]; }
  const ma = mean(a), mbb = mean(b), out = new Uint8ClampedArray(count);
  for (let p = 0; p < count; p++) out[p] = ((ma[p] * guide[p] + mbb[p] - 0.06) / 0.88) * 255;
  return out;
}

/** Ready-made looks. Each is only a set of slider settings, so it can be changed afterwards. */
export const LOOKS = {
  bright: ["Bright", { exposure: 22, shadows: 25, colour: 10, clarity: 8 }],
  lively: ["Lively", { contrast: 12, colour: 32, clarity: 18, sharpness: 10 }],
  warm: ["Warm", { warmth: 34, exposure: 6, colour: 8 }],
  cool: ["Cool", { warmth: -32, contrast: 8 }],
  strong: ["Strong", { contrast: 34, clarity: 45, sharpness: 20 }],
  soft: ["Soft", { contrast: -14, exposure: 10, fade: 24, warmth: 8 }],
  old: ["Old photo", { colour: -45, warmth: 40, fade: 45, vignette: 35 }],
  grey: ["Black and white", { colour: -100, contrast: 14, clarity: 15 }],
};
