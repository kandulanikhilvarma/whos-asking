import head from "./head.json" with { type: "json" };
import { TACTICS } from "./tactics.ts";
import type { Evidence, TacticId } from "./types.ts";

/** Which sentence model the head was trained on. A different model needs a new head. */
export const MEANING_MODEL = "Xenova/all-MiniLM-L6-v2";

export type Hint = Pick<Evidence, "tactic" | "quote">;

export interface Head {
  tactics: Record<TacticId, { w: number[]; b: number }>;
  marks: Record<TacticId, number>;
}
const TRAINED = head as Head;

const MAX_UNITS = 24;
/** Shorter pieces carry too little meaning to judge. The phrase rules still read them. */
const MIN_WORDS = 4;
/** Sentence vectors barely notice "not", so "never share your PIN" looks like a request for it. */
const REFUSAL = /\b(?:never|not|don['\u2019]?t|won['\u2019]?t|can['\u2019]?t|cannot|no need|nothing|without)\b/i;

/** Each sentence, and each pair of neighbours, copied exactly so the text can be quoted back. */
export function units(text: string): string[] {
  const spans = [...text.slice(0, 4000).matchAll(/[^.!?]+[.!?]*/g)]
    .map((m) => ({ from: m.index, to: m.index + m[0].length }))
    .filter((s) => /[\p{L}\p{N}]{2}/u.test(text.slice(s.from, s.to)));
  const cut = (from: number, to: number) => text.slice(from, to).trim();
  const single = spans.map((s) => cut(s.from, s.to));
  const pairs = spans.slice(1).map((s, i) => cut(spans[i]!.from, s.to));
  return [...single, ...pairs].filter((u) => u.split(/\s+/).length >= MIN_WORDS).slice(0, MAX_UNITS);
}

const logistic = (x: number) => 1 / (1 + Math.exp(-x));

export function scores(vector: ArrayLike<number>, h: Head = TRAINED): Record<TacticId, number> {
  const out = {} as Record<TacticId, number>;
  for (const { id } of TACTICS) {
    const { w, b } = h.tactics[id];
    let sum = b;
    for (let i = 0; i < w.length; i++) sum += w[i]! * vector[i]!;
    out[id] = logistic(sum);
  }
  return out;
}

/**
 * For each tactic, the unit that says it most clearly, if any passes that tactic's mark.
 * Weak tactics are left to the rules: honest calls are full of offices and times of day.
 */
export function hints(texts: readonly string[], vectors: readonly ArrayLike<number>[], h: Head = TRAINED): Hint[] {
  const all = vectors.map((v) => scores(v, h));
  return TACTICS.filter((t) => t.kind !== "weak").flatMap(({ id, kind }): Hint[] => {
    let best = -1;
    for (const [i, s] of all.entries()) {
      if (s[id] < h.marks[id] || (kind === "ask" && REFUSAL.test(texts[i]!))) continue;
      if (best < 0 || s[id] > all[best]![id]) best = i;
    }
    return best < 0 ? [] : [{ tactic: id, quote: texts[best]! }];
  });
}
