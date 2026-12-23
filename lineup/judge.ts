import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { AutoModelForSequenceClassification, AutoTokenizer } from "@huggingface/transformers";
import { HUNCH_MODEL, HYPOTHESIS, suspicion } from "../core/hunch.ts";

const dir = new URL("./.cache/", import.meta.url);
const file = new URL("./suspicion.json", dir);
const key = (text: string) => createHash("sha1").update(text).digest("base64url").slice(0, 16);
const cache: Record<string, number> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
let loaded: Promise<(text: string) => Promise<number>> | null = null;

async function load() {
  const tok = await AutoTokenizer.from_pretrained(HUNCH_MODEL);
  const net = await AutoModelForSequenceClassification.from_pretrained(HUNCH_MODEL, { dtype: "q8" });
  return async (text: string) => {
    const { logits } = await net(tok([text], { text_pair: [HYPOTHESIS], truncation: true }));
    return suspicion((logits.tolist() as number[][])[0]!);
  };
}

/** The same model and precision the browser uses. Scores are kept between runs. */
export async function judge(text: string): Promise<number> {
  return (cache[key(text)] ??= +(await (await (loaded ??= load()))(text)).toFixed(4));
}

export function keepScores() {
  mkdirSync(dir, { recursive: true });
  const now = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  writeFileSync(file, JSON.stringify({ ...now, ...cache }));
}
