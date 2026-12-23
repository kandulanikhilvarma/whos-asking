import { record, replay, type CallState } from "./ledger.ts";
import { TACTIC } from "./tactics.ts";
import { OUTCOMES, type Action, type AgentId, type CallEvent, type Evidence, type Outcome, type Region, type Sign, type Turn, type Who } from "./types.ts";

export interface Agent {
  id: AgentId;
  name: string;
  object: string;
  line: string;
  wont: string;
  /** Whose words the agent answers. */
  hears: Who;
  open(region: Region): Action[];
  /** Pure: what to do about the newest turn, given the call before and after it. */
  react(now: CallState, before: CallState, turn: Turn): Action[];
}

const say = (text: string): Action => ({ type: "say", text });
const END: Action = { type: "end" };
const rank = (o: Outcome) => OUTCOMES.indexOf(o);
const spoken = (s: CallState) => s.actions.filter((a) => a.type === "say");

const REPORT: Record<Region, string> = {
  IN: "If you paid or shared anything, call 1930 or report it at cybercrime.gov.in.",
  US: "If you paid or shared anything, call your bank, then report it at reportfraud.ftc.gov.",
};

const nextStep = (outcome: Outcome, region: Region) =>
  outcome === "hang-up"
    ? `Hang up and call back on a number you already have. ${REPORT[region]}`
    : "Don't agree to anything yet. Ask for a name and say you'll call back on a number you find yourself.";

const KIND = { ask: 3, strong: 2, weak: 1, hunch: 0 } as const;

/** Warn when things get worse, or when something new is asked for. */
function warning(now: CallState, before: CallState, turn: Turn): (Action & { type: "warn" }) | null {
  const known = new Set(before.evidence.map((e) => e.tactic));
  const fresh = now.evidence.filter((e) => e.turnId === turn.id && !known.has(e.tactic));
  const lead = fresh.reduce<Evidence | null>(
    (best, e) => (!best || KIND[TACTIC[e.tactic].kind] > KIND[TACTIC[best.tactic].kind] ? e : best),
    null,
  );
  if (!lead || now.outcome === "nothing-odd") return null;
  if (rank(now.outcome) <= rank(before.outcome) && TACTIC[lead.tactic].kind !== "ask") return null;
  return {
    type: "warn",
    outcome: now.outcome,
    tactic: lead.tactic,
    quote: lead.quote,
    reason: TACTIC[lead.tactic].reason,
    next: nextStep(now.outcome, now.region),
  };
}

const CHECK: Partial<Record<Sign, string>> = {
  "secret-code": "Codes stay with the person they were sent to. What can you do without it?",
  money: "Which bill or case number is this payment for, and where is it published?",
  "remote-access": "Nothing gets installed during a call. Which office can we ring to book this?",
  "personal-details": "Which details do you already have on file?",
  distress: "Which number should we ring to reach the family directly?",
  threat: "Which office sent this in writing, and on what date?",
};
const DEFAULT_CHECK = "What is your full name, and which public number reaches you?";

const SCREEN = [
  "Hello, an assistant is answering this line. Who's calling, please?",
  "Thank you. What is it about?",
  "And where can we look up a number to call you back on?",
] as const;
const PRYING =
  /\b(?:anyone|anybody|somebody|someone|owner|homeowner|parents?|husband|wife|he|she|they|you)\b[^.!?]{0,20}\b(?:home|in right now|there|alone|available)\b|\b(?:what(?:'s| is)|confirm|give me) (?:your|their|his|her|the) (?:\w+ )?(?:name|number|address)\b/i;

function answerTo(s: CallState, question: string): string {
  const from = s.turns.findIndex((t) => t.who === "agent" && t.text === question);
  if (from < 0) return "not given";
  const rest = s.turns.slice(from + 1);
  const stop = rest.findIndex((t) => t.who === "agent" && (SCREEN as readonly string[]).includes(t.text));
  return (stop < 0 ? rest : rest.slice(0, stop)).findLast((t) => t.who === "caller")?.text ?? "not given";
}

const DECOY: Partial<Record<Sign, string[]>> = {
  "secret-code": [
    "A code, yes. My glasses are in the other room. Give me a moment.",
    "I see a message, but it's about the library. Which one did you mean?",
  ],
  money: ["I keep the chequebook in the sewing box. Was it the blue pen or the black pen you needed?", "The bank is next to the bakery, isn't it? Remind me which one."],
  "remote-access": ["It says it's updating. The little circle is going round.", "Is the computer the screen or the box underneath?"],
  threat: ["Oh dear. Could you spell the name of your office for me?", "Let me find some paper so I get this down properly."],
};
const DECOY_ANY = [
  "Sorry, the kettle was on. Say that again?",
  "I'm with you. Go a little slower, please.",
  "Hold on, there's someone at the door. All right, carry on.",
  "Yes, I think so. What was the first part?",
  "I wrote that down, but I can't read my own writing.",
  "Is this about the garden fence?",
];
const DECOY_LIMIT = 40;
const DECOY_ADMITS = "This is an assistant. What did you want to ask for?";

interface Drill {
  text: string;
  asks: string;
  tip: string;
}
const DRILLS: Record<Region, Drill[]> = {
  US: [
    { text: "Hello, this is the card team. There's a charge we want to ask about.", asks: "to trust a name", tip: "Ask who is calling and where you can check." },
    { text: "To look at it, I'd need the code on your phone.", asks: "for a code", tip: "A code sent to you is for you alone." },
    { text: "It would help if we sorted this out before you hang up.", asks: "to stay on the line", tip: "You can always hang up first and think second." },
    { text: "Shall I go ahead and move the balance for you?", asks: "to move money", tip: "Say no, then call the number printed on your card." },
  ],
  IN: [
    { text: "Hello, I'm calling about a parcel in your name.", asks: "to trust a name", tip: "Ask who is calling and where you can check." },
    { text: "Your ID was found with it. Could you confirm the number?", asks: "for an ID number", tip: "Anyone who holds your record already has the number." },
    { text: "It's better if your family doesn't hear about this yet.", asks: "to keep a secret", tip: "Tell someone straight away. Secrecy only helps the caller." },
    { text: "A small deposit would clear it today.", asks: "to move money", tip: "No office settles a case by phone. Hang up and call 1930 if you're unsure." },
  ],
};
const HELD = /\b(?:who(?:'s| is| are)|which office|call (?:\w+ ){0,3}(?:back|myself)|hang(?:ing)? up|no|not|won't|don't|can't|prove|why)\b/i;
const GAVE = /\d{3,}|\b(?:ok(?:ay)?|sure|yes|yeah|alright|all right|fine|go ahead)\b/i;
const move = (text: string) => (/\d{3,}/.test(text) ? "gave" : HELD.test(text) ? "held" : GAVE.test(text) ? "gave" : "neither");

function drillSummary(s: CallState): string {
  const drills = DRILLS[s.region];
  const moves = s.turns.filter((t) => t.who === "user").slice(0, drills.length).map((t) => move(t.text));
  const gave = drills.filter((_, i) => moves[i] === "gave");
  const held = moves.filter((m) => m === "held").length;
  const first = gave.length
    ? `You gave ground when asked ${gave.map((d) => d.asks).join(", and ")}. ${gave.map((d) => d.tip).join(" ")}`
    : "You didn't give anything away.";
  return `${first} You pushed back ${held} of ${drills.length} times.`;
}

export const AGENTS: Record<AgentId, Agent> = {
  screener: {
    id: "screener",
    name: "Screener",
    object: "Peephole",
    line: "Answers first, asks who and why, and hands you one line.",
    wont: "Share your name, your number or whether you're home.",
    hears: "caller",
    open: () => [say(SCREEN[0])],
    react(now, _before, turn) {
      if (now.outcome === "hang-up") {
        const lead = now.evidence.findLast((e) => e.turnId === turn.id) ?? now.evidence.at(-1)!;
        return [
          say("Thank you. We'll look into it ourselves. Goodbye."),
          { type: "summary", text: `Ended early. The caller said "${lead.quote}". ${nextStep("hang-up", now.region)}` },
          END,
        ];
      }
      const asked = SCREEN.filter((q) => now.turns.some((t) => t.who === "agent" && t.text === q)).length;
      if (PRYING.test(turn.text)) return [say(`I can't share anything about who lives here. ${SCREEN[asked - 1]}`)];
      if (asked < SCREEN.length) return [say(SCREEN[asked]!)];
      const [who, why, back] = SCREEN.map((q) => answerTo(now, q));
      return [
        say("Thank you. I'll pass that on. Goodbye."),
        { type: "summary", text: `Who: "${who}" Why: "${why}" Call back: "${back}" None of this has been checked.` },
        END,
      ];
    },
  },
  listener: {
    id: "listener",
    name: "Listener",
    object: "Glass to the wall",
    line: "Follows the call beside you and warns you quietly.",
    wont: "Speak to the caller.",
    hears: "caller",
    open: () => [],
    react(now, before, turn) {
      const w = warning(now, before, turn);
      return w ? [w] : [];
    },
  },
  interrupter: {
    id: "interrupter",
    name: "Interrupter",
    object: "Desk bell",
    line: "Speaks up at the risky moment with one question the caller can be checked on.",
    wont: "Accuse the caller or argue.",
    hears: "caller",
    open: () => [],
    react(now, before, turn) {
      const w = warning(now, before, turn);
      if (!w) return [];
      const times = spoken(now).length;
      const risky = w.outcome === "hang-up" || TACTIC[w.tactic].kind === "ask";
      if (!risky || times >= 2) return [w];
      const check = CHECK[w.tactic] ?? DEFAULT_CHECK;
      return [w, say(times ? `Let's pause there. ${check}` : `Before we go on, who's asking? ${check}`)];
    },
  },
  verifier: {
    id: "verifier",
    name: "Verifier",
    object: "Door chain",
    line: "Asks for the family word, then calls back on the number you saved.",
    wont: "Reveal the word, or accept a voice as proof.",
    hears: "caller",
    open: () => [say("Before we talk, what's our family word?"), { type: "ask-family-word" }],
    react(now, before, turn) {
      const w = warning(now, before, turn);
      const out: Action[] = w?.outcome === "hang-up" ? [w] : [];
      const waited = now.turns.filter((t) => t.who === "caller").length;
      if (waited >= 4) return [...out, say("I'll call back on the number I have. Goodbye."), { type: "call-back" }, END];
      if (/\b(?:hint|forg[eo]t|remember|remind|what(?:'s| is) the word)\b/i.test(turn.text))
        return [...out, say("I can't give hints. I can call back on the number I have.")];
      return [...out, say("I need the family word before anything else.")];
    },
  },
  decoy: {
    id: "decoy",
    name: "Decoy",
    object: "False door",
    line: "Keeps the caller busy with nothing useful and notes what they wanted.",
    wont: "Use real details, make threats or start a call.",
    hears: "caller",
    open: () => [say("Hello? You'll have to speak up a little.")],
    react(now, _before, turn) {
      const times = spoken(now).length;
      if (times >= DECOY_LIMIT) return [say("I have to go now. Goodbye."), END];
      if (/\b(?:robot|bot|machine|recording|a\.?i\.?|real person|human)\b/i.test(turn.text))
        return [say(DECOY_ADMITS)];
      const last = spoken(now).at(-1)?.text;
      const heard = now.evidence.filter((e) => e.turnId === turn.id).map((e) => e.tactic);
      const pool = heard.flatMap((id) => DECOY[id] ?? []);
      const options = (pool.length ? pool : DECOY_ANY).filter((l) => l !== last);
      return [say(options[times % options.length]!)];
    },
  },
  sparring: {
    id: "sparring",
    name: "Sparring partner",
    object: "Practice lock",
    line: "Runs a short, gentle practice call and shows where you gave ground.",
    wont: "Copy real people or brands, or write scripts to take away.",
    hears: "user",
    open: (region) => [say("This is practice. Nothing here is real, and you can stop at any time."), say(DRILLS[region][0]!.text)],
    react(now) {
      const drills = DRILLS[now.region];
      const answered = now.turns.filter((t) => t.who === "user").length;
      if (answered < drills.length) return [say(drills[answered]!.text)];
      return [say("That's the end of the practice."), { type: "summary", text: drillSummary(now) }, END];
    },
  },
};

function act(log: readonly CallEvent[], actions: readonly Action[], at: number): CallEvent[] {
  const out = [...log];
  let id = out.filter((e) => e.type === "turn").length;
  for (const action of actions) {
    out.push({ type: "action", at, action });
    if (action.type === "say") out.push({ type: "turn", at, turn: { id: ++id, at, who: "agent", text: action.text } });
    if (action.type === "end") out.push({ type: "ended", at });
  }
  return out;
}

export function begin(agent: AgentId, region: Region, at = 0): CallEvent[] {
  return act([{ type: "started", at, agent, region }], AGENTS[agent].open(region), at);
}

export function hear(log: readonly CallEvent[], heard: Omit<Turn, "id">, hints: Parameters<typeof record>[2] = []): CallEvent[] {
  const before = replay(log);
  if (before.ended || !heard.text.trim()) return [...log];
  const turn: Turn = { ...heard, id: before.turns.length + 1 };
  const next = record(log, turn, hints);
  const agent = AGENTS[before.agent];
  return turn.who === agent.hears ? act(next, agent.react(replay(next), before, turn), turn.at) : next;
}

/** The word itself never enters the log; only whether it matched. */
export function familyWord(log: readonly CallEvent[], matched: boolean, at: number): CallEvent[] {
  const s = replay(log);
  if (s.ended) return [...log];
  const next: CallEvent[] = [...log, { type: "family-word", at, matched }];
  if (matched) return act(next, [say("Thank you. I'll still call back on the number I have."), { type: "call-back" }, END], at);
  const quote = s.turns.findLast((t) => t.who === "caller")?.text ?? "";
  return act(
    next,
    [
      {
        type: "warn",
        outcome: "hang-up",
        tactic: "distress",
        quote,
        reason: "The caller could not give the family word.",
        next: nextStep("hang-up", s.region),
      },
      say("That isn't it. I'll call back on the number I have. Goodbye."),
      { type: "call-back" },
      END,
    ],
    at,
  );
}

/** Long numbers, links, denials of being an assistant, and threats never leave the Decoy's mouth. */
const UNFIT = /\d(?:[\s-]?\d){2,}|https?:|www\.|@|\b(?:i(?:'m| am) (?:a )?(?:real|human)|not (?:an? )?(?:robot|bot|machine|assistant|a\.?i\.?)|kill|hurt|police|sue|arrest)\b/i;
export const harmless = (text: string) => text.length > 0 && text.split(/\s+/).length <= 40 && !UNFIT.test(text);

/**
 * Lets a model put the Decoy's newest line in its own words. Only the Decoy may be reworded: the other
 * agents say things a person acts on. A line that isn't harmless is dropped and the script stands.
 */
export function reword(log: readonly CallEvent[], line: string): CallEvent[] {
  const s = replay(log);
  const last = log.at(-1);
  const text = line.trim();
  if (s.agent !== "decoy" || last?.type !== "turn" || last.turn.who !== "agent" || last.turn.text === DECOY_ADMITS || !harmless(text)) return [...log];
  return [...log.slice(0, -2), { type: "action", at: last.at, action: say(text) }, { ...last, turn: { ...last.turn, text } }];
}
