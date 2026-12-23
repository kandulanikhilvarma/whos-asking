import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pipeline } from "@huggingface/transformers";
import { MEANING_MODEL } from "../core/meaning.ts";

const dir = new URL("./.cache/", import.meta.url);
const file = new URL("./vectors.json", dir);
const key = (text: string) => createHash("sha1").update(text).digest("base64url").slice(0, 16);

/** Embeds with the same model and precision the browser uses. Vectors are kept between runs unless keep is false. */
export async function embed(texts: readonly string[], keep = true): Promise<Map<string, number[]>> {
  const cache: Record<string, number[]> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const missing = [...new Set(texts)].filter((t) => !cache[key(t)]).sort((a, b) => a.length - b.length);
  if (missing.length) {
    const run = await pipeline("feature-extraction", MEANING_MODEL, { dtype: "q8" });
    for (let i = 0; i < missing.length; i += 32) {
      const batch = missing.slice(i, i + 32);
      const out = await run(batch, { pooling: "mean", normalize: true });
      (out.tolist() as number[][]).forEach((v, j) => (cache[key(batch[j]!)] = v.map((x) => +x.toFixed(4))));
    }
    if (keep) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, JSON.stringify(cache));
    }
  }
  return new Map(texts.map((t) => [t, cache[key(t)]!]));
}
