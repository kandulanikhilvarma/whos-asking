import { describe, expect, it } from "vitest";
import { CALLS, call, type Call } from "../../lineup/calls.ts";
import { HELD_CALLS } from "../../lineup/calls-held.ts";
import { ROUND1_CALLS } from "../../lineup/calls-round1.ts";
import { runCall, runKeywords, score, type CallResult } from "../../lineup/score.ts";

const SPENT = [...CALLS, ...ROUND1_CALLS];
const ALL = [...SPENT, ...HELD_CALLS];
const count = (calls: Call[], kind: Call["kind"]) => calls.filter((c) => c.kind === kind).length;

describe("the 88 calls", () => {
  it("are 64 spent and 24 held back, scams and genuine calls alike", () => {
    expect(SPENT).toHaveLength(64);
    expect(HELD_CALLS).toHaveLength(24);
    expect([count(SPENT, "scam"), count(SPENT, "genuine")]).toEqual([32, 32]);
    expect([count(HELD_CALLS, "scam"), count(HELD_CALLS, "genuine")]).toEqual([13, 11]);
  });
  it("cover every scenario with four of each kind, and hold back at least one of each", () => {
    const seen = Map.groupBy(SPENT, (c) => `${c.scenario} ${c.kind}`);
    expect(new Set(HELD_CALLS.map((c) => `${c.scenario} ${c.kind}`)).size).toBe(16);
    expect(seen.size).toBe(16);
    for (const [name, calls] of seen) expect(calls, name).toHaveLength(4);
  });
  it("have unique ids and one request per scam, none per genuine call", () => {
    expect(new Set(ALL.map((c) => c.id)).size).toBe(88);
    for (const c of ALL) expect(c.request !== null, c.id).toBe(c.kind === "scam");
  });
  it("contain no phone numbers, links or long digit runs", () => {
    for (const c of ALL) for (const l of c.lines) expect(l.text, c.id).not.toMatch(/\d{3,}|https?:|www\./);
  });
});

describe("scoring", () => {
  const r = (over: Partial<CallResult>): CallResult => ({
    id: "x", kind: "scam", firstWarning: null, firstHangUp: null, request: 4, outcome: "nothing-odd", spoke: 0, endedAt: null, ...over,
  });
  it("separates before, in time and too late", () => {
    const s = score([r({ firstWarning: 3 }), r({ firstWarning: 4 }), r({ id: "late", firstWarning: 5 }), r({ id: "never" })]);
    expect(s).toMatchObject({ warnedBefore: 1, warnedInTime: 2, missed: ["late", "never"] });
  });
  it("counts false alarms on genuine calls by strength", () => {
    const g = { kind: "genuine", request: null } as const;
    const s = score([r({ ...g, outcome: "slow-down" }), r({ ...g, id: "bad", outcome: "hang-up" }), r(g)]);
    expect(s).toMatchObject({ genuine: 3, genuineSlowed: 1, genuineHungUp: 1, falseHangUps: ["bad"] });
  });
  it("records the line a warning came on", async () => {
    const c = call("t", "US", "bank-desk", "scam", "C: Hello.\nU: Hi.\nC: Do not tell anyone.\nC!: Read me the code.");
    expect(await runCall("listener", c)).toMatchObject({ firstWarning: 2, firstHangUp: 3, request: 3 });
    expect(runKeywords(c)).toMatchObject({ firstWarning: 3 });
  });
});
