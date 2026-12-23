import { describe, expect, it, vi } from "vitest";
import { FRAME, Segmenter } from "../../adapters/segment.ts";
import { Session, type Parts, type Voice } from "../../adapters/session.ts";
import { checkWord, hideWord } from "../../adapters/word.ts";
import { SAMPLES } from "../../content/samples.ts";

const silent = (): Voice => ({ speak: async () => {}, stop() {} });
const open = (parts: Partial<Parts> = {}) => new Session({ agent: "listener", region: "US", voice: silent(), clock: () => 0, ...parts });

describe("sample calls", () => {
  for (const sample of SAMPLES)
    for (const agent of sample.agents)
      it(`${sample.id} with the ${agent} ends at ${sample.ends}`, async () => {
        const s = open({ agent, region: sample.region });
        void s.start();
        for (const line of sample.lines) void s.take({ ...line, aloud: true });
        await s.settled();
        expect(s.get().call.outcome).toBe(sample.ends);
      });
});

describe("session", () => {
  it("keeps lines in order even when the model is slow on the first", async () => {
    const waits = [30, 0];
    const s = open({ think: async () => new Promise((done) => setTimeout(() => done([]), waits.shift())) });
    void s.start();
    void s.take({ who: "caller", text: "First." });
    void s.take({ who: "caller", text: "Second." });
    await s.settled();
    expect(s.get().call.turns.map((t) => t.text)).toEqual(["First.", "Second."]);
  });

  it("still warns from the rules when the model fails", async () => {
    const s = open({ think: async () => Promise.reject(new Error("no model")) });
    void s.start();
    await s.take({ who: "caller", text: "Read me the code we sent to your phone." });
    expect(s.get().call.outcome).toBe("hang-up");
  });

  it("says a warning once and stops talking when ended", async () => {
    const warned = vi.fn();
    const voice = { speak: vi.fn(async () => {}), stop: vi.fn() };
    const s = open({ agent: "interrupter", voice, warned });
    void s.start();
    await s.take({ who: "caller", text: "Read me the code we sent to your phone." });
    expect(warned).toHaveBeenCalledOnce();
    expect(voice.speak).toHaveBeenCalledOnce();
    s.end();
    expect(voice.stop).toHaveBeenCalled();
    await s.take({ who: "caller", text: "Hello?" });
    expect(s.get().call.turns.at(-1)?.text).not.toBe("Hello?");
  });

  it("never writes a real family word to the log", async () => {
    const word = await hideWord("Mango pickle");
    const s = open({ agent: "verifier", checkWord: (t) => checkWord(t, word) });
    void s.start();
    await s.take({ who: "caller", text: "It's mango pickle, amma." });
    expect(s.get().call.familyWord).toBe("right");
    expect(JSON.stringify(s.get().log).toLowerCase()).not.toContain("mango");
  });
});

describe("family word", () => {
  it("matches inside a sentence, and tells a wrong guess from ordinary talk", async () => {
    const word = await hideWord("Mango pickle");
    expect(JSON.stringify(word).toLowerCase()).not.toContain("mango");
    expect(await checkWord("Oh! MANGO-pickle, of course", word)).toBe(true);
    expect(await checkWord("Is it Buster?", word)).toBe(false);
    expect(await checkWord("Please, I need your help", word)).toBeNull();
  });
});

describe("segmenter", () => {
  const frame = () => new Float32Array(FRAME);
  it("returns one stretch per pause and ignores clicks", () => {
    const s = new Segmenter();
    const feed = (chance: number, times: number) => Array.from({ length: times }, () => s.push(frame(), chance)).filter(Boolean);
    expect(feed(0, 50)).toHaveLength(0);
    expect(feed(0.9, 20)).toHaveLength(0);
    expect(feed(0, 30)).toHaveLength(1);
    expect([...feed(0.9, 2), ...feed(0, 40)]).toHaveLength(0);
  });
  it("cuts a monologue so a warning can't be delayed forever", () => {
    const s = new Segmenter();
    expect(Array.from({ length: 600 }, () => s.push(frame(), 1)).filter(Boolean).length).toBeGreaterThanOrEqual(2);
  });
});
