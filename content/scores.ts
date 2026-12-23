import dialogue from "../lineup/results/dialogue.json";
import held from "../lineup/results/held.json";
import machine from "../lineup/results/agents.json";
import spent from "../lineup/results/spent.json";
import tube from "../lineup/results/youtube.json";

export const SCORED = ["listener", "interrupter", "screener", "decoy", "keywords"] as const;
export type Scored = (typeof SCORED)[number];

export const NAME: Record<Scored, string> = {
  listener: "Listener",
  interrupter: "Interrupter",
  screener: "Screener",
  decoy: "Decoy",
  keywords: "Keyword list",
};

export interface Score {
  scams: number;
  warnedBefore: number;
  warnedInTime: number;
  warnedEver: number;
  hungUpEver: number;
  toldToHangUp: number;
  genuine: number;
  genuineSlowed: number;
  genuineHungUp: number;
}
interface CallResult {
  id: string;
  kind: string;
  firstWarning: number | null;
  firstHangUp: number | null;
  request: number | null;
}

/** How one agent did on one call. */
export type Mark = "early" | "late" | "missed" | "left" | "slowed" | "cut";

export const MARK: Record<Mark, string> = {
  early: "Warned before the request",
  late: "Warned at the request or after it",
  missed: "Never warned",
  left: "Left alone",
  slowed: "Told to slow down",
  cut: "Told to hang up",
};

function mark(r: CallResult): Mark {
  if (r.kind === "genuine") return r.firstHangUp !== null ? "cut" : r.firstWarning !== null ? "slowed" : "left";
  if (r.firstWarning === null) return "missed";
  return r.request !== null && r.firstWarning < r.request ? "early" : "late";
}

const scoresOf = (set: { scores: object }) => set.scores as Record<string, Score>;
const callsOf = (set: { calls: object }) => set.calls as Record<string, CallResult[]>;

export const HELD = scoresOf(held);
export const SPENT = scoresOf(spent);
export const RAN_ON = held.ranOn;
export const PUBLIC = [
  { name: "Scam and ordinary calls written by a machine", scores: scoresOf(dialogue) },
  { name: "Calls between two chatbots", scores: scoresOf(machine) },
  { name: "Real scam calls, transcribed from YouTube", scores: scoresOf(tube) },
];

/** Rows of marks for the 24 held-back calls, scams first. */
export const MARKS = SCORED.map((id) => {
  const calls = callsOf(held)[id]!;
  return {
    id,
    scams: calls.filter((c) => c.kind === "scam").map((c) => ({ id: c.id, mark: mark(c) })),
    genuine: calls.filter((c) => c.kind === "genuine").map((c) => ({ id: c.id, mark: mark(c) })),
  };
});
