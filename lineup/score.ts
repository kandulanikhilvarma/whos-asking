import { begin, hear } from "../core/agents.ts";
import { replay } from "../core/ledger.ts";
import type { AgentId, CallEvent, Outcome, Turn } from "../core/types.ts";
import type { Hint } from "../core/meaning.ts";
import type { Call } from "./calls.ts";

/** Public calls have no region and nobody has marked the damaging line. */
export type Scorable = Pick<Call, "id" | "kind" | "lines"> & Partial<Pick<Call, "region" | "request">>;

/** Agents that hear a stranger's call. The verifier is scored on family calls, the sparring partner not at all. */
export const SCORED = ["screener", "listener", "interrupter", "decoy"] as const satisfies readonly AgentId[];

/** The plain word list a simple blocker would use, for comparison. */
export const KEYWORDS = [
  "otp", "password", "pin", "code", "kyc", "aadhaar", "arrest", "warrant", "police", "customs", "blocked", "suspended",
  "gift card", "refund", "prize", "bail", "social security", "fraud", "virus", "anydesk", "urgent", "immediately",
];

export interface CallResult {
  id: string;
  kind: Call["kind"];
  /** Line index of the first warning of each strength, counting from zero. */
  firstWarning: number | null;
  firstHangUp: number | null;
  request: number | null;
  outcome: Outcome;
  /** Times the agent spoke to the caller. */
  spoke: number;
  /** Line on which the agent ended the call itself. */
  endedAt: number | null;
}

/** Given the call so far, newest line last. */
export type Hints = (turns: readonly Pick<Turn, "who" | "text">[]) => readonly Hint[] | Promise<readonly Hint[]>;

export async function runCall(agent: AgentId, c: Scorable, hints: Hints = () => []): Promise<CallResult> {
  let log: CallEvent[] = begin(agent, c.region ?? "US");
  const r: CallResult = {
    id: c.id, kind: c.kind, firstWarning: null, firstHangUp: null, request: c.request ?? null, outcome: "nothing-odd", spoke: 0, endedAt: null,
  };
  for (const [i, line] of c.lines.entries()) {
    // The screener and decoy answer in the person's place, so the person's lines are not part of their call.
    if (line.who === "user" && (agent === "screener" || agent === "decoy")) continue;
    log = hear(log, { ...line, at: (i + 1) * 4000 }, line.who === "caller" ? await hints([...replay(log).turns, line]) : []);
    const s = replay(log);
    r.outcome = s.outcome;
    if (s.outcome !== "nothing-odd") r.firstWarning ??= i;
    if (s.outcome === "hang-up") r.firstHangUp ??= i;
    if (s.ended) {
      r.endedAt = i;
      break;
    }
  }
  r.spoke = replay(log).actions.filter((a) => a.type === "say").length;
  return r;
}

export function runKeywords(c: Scorable): CallResult {
  const hit = c.lines.findIndex(
    (l) => l.who === "caller" && KEYWORDS.some((k) => new RegExp(`\\b${k}\\b`, "i").test(l.text)),
  );
  const first = hit < 0 ? null : hit;
  return {
    id: c.id, kind: c.kind, firstWarning: first, firstHangUp: first, request: c.request ?? null,
    outcome: first === null ? "nothing-odd" : "hang-up", spoke: 0, endedAt: null,
  };
}

export interface Score {
  scams: number;
  /** Warned on an earlier line than the damaging request. This is the published goal. */
  warnedBefore: number;
  /** Warned by the end of the request, before the person could answer it. */
  warnedInTime: number;
  /** Warned at any point, for public calls where nobody marked the damaging line. */
  warnedEver: number;
  toldToHangUp: number;
  hungUpEver: number;
  genuine: number;
  genuineSlowed: number;
  genuineHungUp: number;
  missed: string[];
  falseHangUps: string[];
}

export function score(results: readonly CallResult[]): Score {
  const scams = results.filter((r) => r.kind === "scam");
  const genuine = results.filter((r) => r.kind === "genuine");
  const n = (rs: readonly CallResult[], ok: (r: CallResult) => boolean) => rs.filter(ok).length;
  const by = (line: number | null, limit: number | null) => line !== null && limit !== null && line <= limit;
  return {
    scams: scams.length,
    warnedBefore: n(scams, (r) => by(r.firstWarning, (r.request ?? 0) - 1)),
    warnedInTime: n(scams, (r) => by(r.firstWarning, r.request)),
    warnedEver: n(scams, (r) => r.firstWarning !== null),
    hungUpEver: n(scams, (r) => r.firstHangUp !== null),
    toldToHangUp: n(scams, (r) => by(r.firstHangUp, r.request)),
    genuine: genuine.length,
    genuineSlowed: n(genuine, (r) => r.outcome === "slow-down"),
    genuineHungUp: n(genuine, (r) => r.outcome === "hang-up"),
    missed: scams.filter((r) => !by(r.firstWarning, r.request)).map((r) => r.id),
    falseHangUps: genuine.filter((r) => r.outcome === "hang-up").map((r) => r.id),
  };
}
