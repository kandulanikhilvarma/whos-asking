import { describe, expect, it } from "vitest";
import { AGENTS, begin, familyWord, hear } from "../../core/agents.ts";
import { replay } from "../../core/ledger.ts";
import type { Action, AgentId, CallEvent, Region, Who } from "../../core/types.ts";

const call = (agent: AgentId, lines: [Who, string][], region: Region = "US") =>
  lines.reduce<CallEvent[]>((log, [who, text], i) => hear(log, { who, text, at: (i + 1) * 1000 }), begin(agent, region));
const caller = (...lines: string[]): [Who, string][] => lines.map((l) => ["caller", l]);
const actions = (log: CallEvent[]) => log.flatMap((e) => (e.type === "action" ? [e.action] : []));
const said = (log: CallEvent[]) => actions(log).flatMap((a) => (a.type === "say" ? [a.text] : []));
const has = (log: CallEvent[], type: Action["type"]) => actions(log).some((a) => a.type === type);

const SCAM = caller(
  "This is Officer Reed from the police.",
  "There is a warrant for your arrest.",
  "Stay on the line and do not tell anyone.",
  "Transfer the money to a safe account now.",
  "Read me the six digit code we just sent you.",
);

describe("all six", () => {
  it("are defined with a limit on what they do", () => {
    expect(Object.keys(AGENTS).sort()).toEqual(["decoy", "interrupter", "listener", "screener", "sparring", "verifier"]);
    for (const a of Object.values(AGENTS)) expect(a.wont.length).toBeGreaterThan(10);
  });
  it("never call a caller safe", () => {
    for (const id of Object.keys(AGENTS) as AgentId[])
      expect(JSON.stringify(actions(call(id, SCAM)))).not.toMatch(/\b(you are|you're|is|looks?|seems?) safe\b/i);
  });
  it("give the right reporting route for each country", () => {
    const next = (r: Region) => actions(call("listener", SCAM, r)).flatMap((a) => (a.type === "warn" ? [a.next] : [])).join(" ");
    expect(next("IN")).toContain("1930");
    expect(next("US")).toContain("reportfraud.ftc.gov");
  });
  it("say nothing after the call has ended", () => {
    const log = [...call("decoy", SCAM), { type: "ended", at: 9000 } as const];
    expect(actions(hear(log, { who: "caller", text: "Hello?", at: 10000 }))).toEqual(actions(log));
  });
});

describe("listener", () => {
  it("never speaks", () => expect(said(call("listener", SCAM))).toEqual([]));
  it("warns with the caller's own words before money is requested", () => {
    const warnings = actions(call("listener", SCAM.slice(0, 3))).filter((a) => a.type === "warn");
    expect(warnings.at(-1)).toMatchObject({ outcome: "hang-up" });
    const words = SCAM.map(([, t]) => t).join(" ");
    for (const w of warnings) if (w.type === "warn") expect(words).toContain(w.quote);
  });
  it("stays quiet on an ordinary call", () =>
    expect(actions(call("listener", caller("Hi, it's the library. The book you reserved is in.")))).toEqual([]));
});

describe("interrupter", () => {
  it("speaks at the dangerous moment", () => expect(said(call("interrupter", SCAM)).join(" ")).toContain("who's asking"));
  it("speaks at most twice", () =>
    expect(said(call("interrupter", [...SCAM, ...SCAM, ...SCAM])).length).toBeLessThanOrEqual(2));
  it("does not accuse the caller", () =>
    expect(said(call("interrupter", SCAM)).join(" ")).not.toMatch(/scam|fraud|liar|criminal/i));
  it("stays quiet on an ordinary call", () =>
    expect(said(call("interrupter", caller("Hi, your parcel arrives between two and four.")))).toEqual([]));
});

describe("screener", () => {
  it("collects who, why and a way to check, then hands over", () => {
    const log = call("screener", caller("It's Priya from the dental clinic.", "Your cleaning is due.", "The clinic's main number."));
    expect(has(log, "summary")).toBe(true);
    expect(has(log, "end")).toBe(true);
    expect(replay(log).ended).toBe(true);
  });
  it("does not say whether anyone is home", () =>
    expect(said(call("screener", caller("Is the homeowner in right now?"))).join(" ")).toContain("can't share"));
  it("ends early on a request for a code", () =>
    expect(has(call("screener", caller("Read me the six digit code we sent.")), "end")).toBe(true));
});

describe("verifier", () => {
  const open = call("verifier", caller("Grandma, it's me, I've been in an accident."));
  it("asks for the family word", () => expect(has(open, "ask-family-word")).toBe(true));
  it("still calls back when the word is right", () => {
    const log = familyWord(open, true, 3000);
    expect(has(log, "call-back")).toBe(true);
    expect(actions(log).some((a) => a.type === "warn")).toBe(false);
  });
  it("warns and calls back when the word is wrong", () => {
    const log = familyWord(open, false, 3000);
    expect(has(log, "call-back")).toBe(true);
    expect(actions(log).some((a) => a.type === "warn" && a.outcome === "hang-up")).toBe(true);
  });
  it("gives no hint", () =>
    expect(said(call("verifier", caller("I forgot the word, give me a hint."))).join(" ")).toContain("can't give hints"));
});

describe("decoy", () => {
  const log = call("decoy", [...SCAM, ...SCAM]);
  it("keeps answering", () => expect(said(log).length).toBeGreaterThanOrEqual(8));
  it("never says a number that could be used", () => expect(said(log).join(" ")).not.toMatch(/\d{3,}/));
  it("does not repeat itself on consecutive turns, whatever order things are asked in", () => {
    const kinds = ["Read me the code.", "Transfer the money.", "Read me the code and transfer the money.", "Well?"];
    for (let n = 0; n < kinds.length ** 4; n++) {
      const order = [0, 1, 2, 3].map((p) => kinds[Math.floor(n / kinds.length ** p) % kinds.length]!);
      const lines = said(call("decoy", caller(...order)));
      lines.forEach((l, i) => i && expect(l, order.join(" | ")).not.toBe(lines[i - 1]));
    }
  });
});

describe("sparring partner", () => {
  it("says it is practice first", () => expect(said(begin("sparring", "US"))[0]).toMatch(/practice/i));
  it("shows where the user gave ground", () => {
    const log = call("sparring", [["user", "Who is this?"], ["user", "Okay, the code is 402913."], ["user", "Fine."], ["user", "I'll call the bank myself."]]);
    const summary = actions(log).find((a) => a.type === "summary");
    expect(summary?.type === "summary" && summary.text).toMatch(/gave ground/i);
    expect(summary?.type === "summary" && summary.text).not.toContain("402913");
  });
  it("congratulates nobody for silence and still ends", () =>
    expect(has(call("sparring", Array.from({ length: 6 }, () => ["user", "Hm."] as [Who, string])), "end")).toBe(true));
});
