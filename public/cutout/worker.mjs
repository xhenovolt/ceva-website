/*
 * Finds the subject of a photo, on the device of whoever edits it. The photo is not sent anywhere.
 * subject.onnx is U-2-Netp, under the Apache 2.0 licence. See LICENCES.md.
 * The ort files come from the onnxruntime-web package: scripts/copy-cutout.mjs puts them here before each build.
 */
import * as ort from "./ort.wasm.min.mjs";

ort.env.wasm.wasmPaths = new URL("./", import.meta.url).href;
ort.env.wasm.numThreads = 1;

const SIZE = 320, MEAN = [0.485, 0.456, 0.406], SPREAD = [0.229, 0.224, 0.225];
let ready;

async function open() {
  const response = await fetch(new URL("./subject.onnx", import.meta.url));
  if (!response.ok) throw new Error("missing");
  const all = Number(response.headers.get("content-length")) || 0;
  const parts = [];
  let got = 0;
  for (const reader = response.body.getReader(); ;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    if (all) self.postMessage({ part: Math.min(1, got / all) });
  }
  return ort.InferenceSession.create(new Uint8Array(await new Blob(parts).arrayBuffer()), { executionProviders: ["wasm"] });
}

self.onmessage = async ({ data: { bitmap } }) => {
  try {
    ready ??= open().catch((error) => { ready = null; throw error; });
    const session = await ready;
    self.postMessage({ part: 1 });
    const w = SIZE, h = SIZE;
    const canvas = new OffscreenCanvas(w, h), draw = canvas.getContext("2d", { willReadFrequently: true });
    draw.fillStyle = "#ffffff";
    draw.fillRect(0, 0, w, h);
    draw.imageSmoothingQuality = "high";
    draw.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const { data } = draw.getImageData(0, 0, w, h), input = new Float32Array(3 * w * h);
    for (let p = 0; p < w * h; p++) for (let c = 0; c < 3; c++) input[c * w * h + p] = (data[p * 4 + c] / 255 - MEAN[c]) / SPREAD[c];
    const answer = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, h, w]) });
    const first = answer[session.outputNames[0]], matte = Float32Array.from(first.data);
    self.postMessage({ matte, width: first.dims.at(-1), height: first.dims.at(-2) }, [matte.buffer]);
  } catch (error) {
    self.postMessage({ problem: String(error?.message ?? error).slice(0, 300) });
  }
};
