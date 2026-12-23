import { TACTIC, findTactics } from "./tactics.ts";
import type { Action, AgentId, CallEvent, Evidence, Outcome, Region, Turn } from "./types.ts";

export interface CallState {
  agent: AgentId;
  region: Region;
  turns: Turn[];
  evidence: Evidence[];
  outcome: Outcome;
  actions: Action[];
  familyWord: "waiting" | "right" | "wrong";
  ended: boolean;
}

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Evidence counts only when its quote was really said by the caller in that turn. */
export function accepts(turns: readonly Turn[], e: Evidence): boolean {
  if (!Object.hasOwn(TACTIC, e.tactic)) return false;
  const turn = turns.find((t) => t.id === e.turnId);
  const quote = plain(e.quote);
  if (!turn || turn.who !== "caller" || !quote) return false;
  if (e.source === "model" && quote.split(" ").length < 2) return false;
  return ` ${plain(turn.text)} `.includes(` ${quote} `);
}

/** Depends only on which tactics were heard, so more evidence can raise it and nothing can lower it. */
export function outcomeOf(evidence: readonly Evidence[]): Outcome {
  const heard = new Set(evidence.map((e) => e.tactic));
  const count = { ask: 0, strong: 0, weak: 0, hunch: 0 };
  for (const id of heard) count[TACTIC[id].kind]++;
  // One guess from the model is worth a pause, never an order to hang up.
  const codeInPlainWords = evidence.some((e) => e.tactic === "secret-code" && e.source === "rules");
  if (codeInPlainWords || count.strong >= 2) return "hang-up";
  if (count.ask && (count.strong || count.weak >= 2)) return "hang-up";
  if (count.ask || count.strong || count.weak >= 2 || count.hunch) return "slow-down";
  return "nothing-odd";
}

/** hints: what the meaning model thinks it heard. They only ever add to what the rules found. */
export function record(log: readonly CallEvent[], turn: Turn, hints: readonly Pick<Evidence, "tactic" | "quote">[] = []): CallEvent[] {
  const rules = findTactics(turn);
  const extra = hints
    .filter((h) => !rules.some((r) => r.tactic === h.tactic))
    .map((h): Evidence => ({ ...h, turnId: turn.id, source: "model" }))
    .filter((e) => accepts([turn], e));
  return [
    ...log,
    { type: "turn", at: turn.at, turn },
    ...[...rules, ...extra].map((evidence): CallEvent => ({ type: "evidence", at: turn.at, evidence })),
  ];
}

export function replay(log: readonly CallEvent[]): CallState {
  const s: CallState = {
    agent: "listener",
    region: "US",
    turns: [],
    evidence: [],
    outcome: "nothing-odd",
    actions: [],
    familyWord: "waiting",
    ended: false,
  };
  for (const e of log) {
    if (e.type === "started") {
      s.agent = e.agent;
      s.region = e.region;
    } else if (e.type === "turn") s.turns.push(e.turn);
    else if (e.type === "evidence") {
      if (accepts(s.turns, e.evidence)) s.evidence.push(e.evidence);
    } else if (e.type === "action") s.actions.push(e.action);
    else if (e.type === "family-word") s.familyWord = e.matched ? "right" : "wrong";
    else s.ended = true;
  }
  s.outcome = s.familyWord === "wrong" ? "hang-up" : outcomeOf(s.evidence);
  return s;
}
