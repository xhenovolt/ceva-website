// Runs before every build and dev start. Puts the files that remove backgrounds where browsers can get them.
import { copyFile, readdir } from "node:fs/promises";

const from = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url), to = new URL("../public/cutout/", import.meta.url);
const wanted = ["ort.wasm.min.mjs", "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm"];
const there = await readdir(from);
const lost = wanted.filter((name) => !there.includes(name));
if (lost.length) { console.error(`onnxruntime-web has no ${lost.join(", ")}. Was it updated? See scripts/copy-cutout.mjs.`); process.exit(1); }
await Promise.all(wanted.map((name) => copyFile(new URL(name, from), new URL(name, to))));
