import { describe, expect, it } from "vitest";
import { begin, hear } from "../../core/agents.ts";
import { HUNCH_MARK, hunch, premise, suspicion } from "../../core/hunch.ts";
import { outcomeOf, replay } from "../../core/ledger.ts";
import { hints, scores, units, type Head } from "../../core/meaning.ts";
import { TACTICS } from "../../core/tactics.ts";
import type { CallEvent, Evidence, Sign, TacticId } from "../../core/types.ts";

/** A head where dimension k of the vector is tactic k. */
const head: Head = {
  tactics: Object.fromEntries(
    TACTICS.map((t, k) => [t.id, { w: TACTICS.map((_, i) => (i === k ? 10 : 0)), b: -5 }]),
  ) as unknown as Head["tactics"],
  marks: Object.fromEntries(TACTICS.map((t) => [t.id, 0.8])) as Head["marks"],
};
const about = (...ids: TacticId[]) => TACTICS.map((t) => (ids.includes(t.id) ? 1 : 0));
const e = (tactic: Sign, source: Evidence["source"] = "model"): Evidence => ({ tactic, turnId: 1, quote: "x y", source });

describe("cutting a turn into sentences", () => {
  it("copies text exactly, so a quote can always be found again", () => {
    const text = "Good morning, madam. Your son\u2019s been hurt! Can you   pay the clinic now?  Yes.";
    for (const u of units(text)) expect(text).toContain(u);
  });
  it("offers neighbours together and skips scraps", () => {
    expect(units("Yes. Go to the shop today. Buy the cards there.")).toEqual([
      "Go to the shop today.", "Buy the cards there.", "Yes. Go to the shop today.", "Go to the shop today. Buy the cards there.",
    ]);
  });
  it("copes with nothing, noise and very long speech", () => {
    expect(units("")).toEqual([]);
    expect(units("... !!! ???")).toEqual([]);
    expect(units("word ".repeat(50_000)).length).toBeLessThanOrEqual(24);
    expect(units("One two three four. ".repeat(500))).toHaveLength(24);
  });
});

describe("hints", () => {
  it("quote the unit that says it most clearly", () => {
    const weaker = about("money").map((x) => x * 0.8);
    expect(hints(["pay a fee at once", "transfer the savings over now"], [weaker, about("money")], head)).toEqual([
      { tactic: "money", quote: "transfer the savings over now" },
    ]);
  });
  it("leave refusals and weak tactics alone", () => {
    expect(hints(["never share your PIN with us"], [about("secret-code")], head)).toEqual([]);
    expect(hints(["this is the tax office"], [about("authority")], head)).toEqual([]);
  });
  it("still hear a tactic that is itself a refusal", () => {
    expect(hints(["do not mention this at home"], [about("secrecy")], head)).toEqual([{ tactic: "secrecy", quote: "do not mention this at home" }]);
  });
  it("say nothing below the mark", () => expect(hints(["how is the garden doing"], [about()], head)).toEqual([]));
  it("come from a trained head of the right shape", () => {
    const s = scores(new Array(384).fill(0));
    for (const t of TACTICS) expect(s[t.id], t.id).toBeLessThan(0.5);
  });
});

describe("a hunch", () => {
  it("reads the last three lines", () => {
    const line = (who: "caller" | "user", text: string) => ({ who, text });
    expect(premise([line("caller", "a"), line("user", "b"), line("caller", "c"), line("user", "d")])).toBe("Person: b\nCaller: c\nPerson: d");
  });
  it("turns logits into a share", () => {
    expect(suspicion([0, 0])).toBe(0.5);
    expect(suspicion([4, -4])).toBeGreaterThan(0.99);
  });
  it("quotes real words and stays quiet below the mark", () => {
    const long = "word ".repeat(400).trim();
    expect(long).toContain(hunch(long, 1)[0]!.quote);
    expect(hunch("Hello, is this a good time?", HUNCH_MARK - 0.01)).toEqual([]);
  });
  it("is worth a pause, and never more", () => {
    expect(outcomeOf([e("hunch")])).toBe("slow-down");
    expect(outcomeOf([e("hunch"), e("hunch"), e("authority", "rules")])).toBe("slow-down");
    for (const t of TACTICS) expect(outcomeOf([e(t.id), e("hunch")]), t.id).toBe(outcomeOf([e(t.id)]) === "nothing-odd" ? "slow-down" : outcomeOf([e(t.id)]));
  });
  it("warns once, with the caller's words", () => {
    const say = (log: CallEvent[], text: string) => hear(log, { who: "caller", text, at: 1 }, hunch(text, 0.9));
    const log = say(say(begin("listener", "US"), "I just need one small favour from you."), "It will only take a minute.");
    const warnings = replay(log).actions.filter((a) => a.type === "warn");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ outcome: "slow-down", tactic: "hunch", quote: "I just need one small favour from you." });
  });
});

describe("the model alone", () => {
  it("cannot order a hang-up over a code it thinks it heard", () => {
    expect(outcomeOf([e("secret-code")])).toBe("slow-down");
    expect(outcomeOf([e("secret-code", "rules")])).toBe("hang-up");
  });
  it("cannot lower what the rules found", () => {
    const text = "Read me the six digit code we sent you.";
    const hints = [{ tactic: "hunch" as const, quote: "words nobody said here" }];
    expect(replay(hear(begin("listener", "US"), { who: "caller", text, at: 1 }, hints)).outcome).toBe("hang-up");
  });
});
