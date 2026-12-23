// Serves the model runtime from this site, so no outside script host is needed.
import { copyFileSync, mkdirSync } from "node:fs";

const from = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url);
const to = new URL("../public/ort/", import.meta.url);
mkdirSync(to, { recursive: true });
for (const kind of [".asyncify", ""])
  for (const end of ["mjs", "wasm"]) {
    const file = `ort-wasm-simd-threaded${kind}.${end}`;
    copyFileSync(new URL(file, from), new URL(file, to));
  }
