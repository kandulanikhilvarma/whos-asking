export type Who = "caller" | "user" | "agent";
export type Region = "IN" | "US";

export interface Turn {
  id: number;
  /** Milliseconds from the start of the call. */
  at: number;
  who: Who;
  text: string;
}

export type TacticId =
  | "authority"
  | "urgency"
  | "threat"
  | "secrecy"
  | "stay-on-line"
  | "distress"
  | "reward"
  | "blocks-checking"
  | "secret-code"
  | "money"
  | "remote-access"
  | "personal-details";

/** A hunch is the model's doubt about the call as a whole, with no single tactic to name. */
export type Sign = TacticId | "hunch";

export interface Evidence {
  tactic: Sign;
  turnId: number;
  /** Words copied from the turn. Evidence without a matching quote is dropped. */
  quote: string;
  source: "rules" | "model";
}

/** Ordered from least to most serious. There is deliberately no "safe". */
export const OUTCOMES = ["nothing-odd", "slow-down", "hang-up"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export type AgentId = "screener" | "listener" | "interrupter" | "verifier" | "decoy" | "sparring";

export type Action =
  | { type: "say"; text: string }
  | { type: "warn"; outcome: Outcome; tactic: Sign; quote: string; reason: string; next: string }
  | { type: "summary"; text: string }
  | { type: "ask-family-word" }
  | { type: "call-back" }
  | { type: "end" };

export type CallEvent =
  | { type: "started"; at: number; agent: AgentId; region: Region }
  | { type: "turn"; at: number; turn: Turn }
  | { type: "evidence"; at: number; evidence: Evidence }
  | { type: "action"; at: number; action: Action }
  | { type: "family-word"; at: number; matched: boolean }
  | { type: "ended"; at: number };
