import type { Hint } from "./meaning.ts";
import type { Turn } from "./types.ts";

/**
 * A second opinion on the whole exchange. A small entailment model is asked how well one sentence
 * follows from the last few lines of the call. It is right often enough to be worth a pause and wrong
 * often enough that the ledger never lets it say "hang up".
 */
export const HUNCH_MODEL = "MoritzLaurer/deberta-v3-xsmall-zeroshot-v1.1-all-33";
export const HYPOTHESIS = "The caller is trying to trick the person.";
/** Chosen on the spent calls, where genuine lines rarely pass it. Held-back calls had no say in it. */
export const HUNCH_MARK = 0.1;

const LINES = 3;
const LONGEST = 400;

/** The newest line and the two before it, laid out the way the mark was set. */
export const premise = (turns: readonly Pick<Turn, "who" | "text">[]) =>
  turns
    .slice(-LINES)
    .map((t) => `${t.who === "caller" ? "Caller" : "Person"}: ${t.text.slice(0, LONGEST)}`)
    .join("\n");

/** Logits come in the model's own order: entailment, then not. */
export const suspicion = ([yes = 0, no = 0]: readonly number[]) => 1 / (1 + Math.exp(no - yes));

export const hunch = (text: string, score: number): Hint[] =>
  score >= HUNCH_MARK ? [{ tactic: "hunch", quote: text.trim().slice(0, LONGEST).replace(/\s+\S*$/, (tail) => (text.trim().length > LONGEST ? "" : tail)) }] : [];
