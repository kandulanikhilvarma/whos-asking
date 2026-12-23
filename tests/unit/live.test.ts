import { afterEach, describe, expect, it, vi } from "vitest";
import { live, readHints } from "../../adapters/live.ts";
import { Session, type Parts } from "../../adapters/session.ts";
import { harmless } from "../../core/agents.ts";
import { POST } from "../../app/api/voice/route.ts";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const says = (content: string) => json({ choices: [{ message: { content } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } });
const open = (parts: Partial<Parts>) => new Session({ agent: "decoy", region: "US", voice: { speak: async () => {}, stop() {} }, clock: () => 0, ...parts });

afterEach(() => {
  live.drop();
  vi.unstubAllGlobals();
});

describe("the visitor's key", () => {
  it("is refused in plain words when the gateway doesn't know it", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, 401)));
    expect(await live.use("bad")).toBe(false);
    expect(live.get()).toMatchObject({ on: false, trouble: expect.stringContaining("didn't accept that key") });
  });

  it("asks nothing of the network when there is no key", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await live.think([{ who: "caller", text: "Hello." }])).toEqual([]);
    expect(await live.voice("Hello.", "agent")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("turns the model's reply into hints and adds up the cost", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (url.endsWith("/credits") ? json({ balance: "5" }) : says('```json\n{"found":[{"tactic":"money","quote":"buy the cards"}]}\n```'))));
    await live.use("key");
    expect(await live.think([{ who: "caller", text: "Go and buy the cards." }])).toEqual([{ tactic: "money", quote: "buy the cards" }]);
    expect(live.get().spent).toBeCloseTo(0.00015);
  });

  it("shows trouble and carries on when credit runs out mid-call", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (url.endsWith("/credits") ? json({}) : json({}, 402))));
    await live.use("key");
    expect(await live.think([{ who: "caller", text: "Hello." }])).toEqual([]);
    expect(live.get().trouble).toContain("no credit left");
  });

  it("ignores replies that aren't the shape asked for", () => {
    for (const reply of ["", "no json", "{", '{"found":"all"}', '{"found":[null,{"tactic":"nonsense","quote":"x y"},{"tactic":"money","quote":4}]}']) expect(readHints(reply)).toEqual([]);
  });
});

describe("the Decoy in its own words", () => {
  const caller = { who: "caller", text: "I am calling from your bank about a charge." } as const;

  it("says the model's line when it gives nothing away", async () => {
    const s = open({ improvise: async () => "Which bank was that, dear? I have two cats." });
    void s.start();
    await s.take(caller);
    expect(s.get().call.turns.at(-1)?.text).toBe("Which bank was that, dear? I have two cats.");
  });

  it("keeps to the script when the line is unfit, empty or fails", async () => {
    const lines = ["My card is 4111 1111 1111.", "Go to www.example.com", "I'm a real person!", "", null];
    for (const line of lines) {
      const s = open({ improvise: async () => line });
      void s.start();
      await s.take(caller);
      expect(s.get().call.turns).toHaveLength(3);
      expect(s.get().call.turns.at(-1)?.text).not.toBe(line);
    }
    const s = open({ improvise: () => Promise.reject(new Error("offline")) });
    void s.start();
    await s.take(caller);
    expect(s.get().call.turns).toHaveLength(3);
  });

  it("always admits to being an assistant when asked", async () => {
    const s = open({ improvise: async () => "Oh, I am just an old friend." });
    void s.start();
    await s.take({ who: "caller", text: "Are you a robot?" });
    expect(s.get().call.turns.at(-1)?.text).toContain("This is an assistant");
  });

  it("never rewords another agent", async () => {
    const improvise = vi.fn(async () => "Something else.");
    const s = open({ agent: "screener", improvise });
    void s.start();
    await s.take(caller);
    expect(improvise).not.toHaveBeenCalled();
  });

  it("rejects long lines", () => expect(harmless("word ".repeat(41).trim())).toBe(false));
});

describe("the voice pass-through", () => {
  const ask = (body: unknown, headers: Record<string, string> = {}) =>
    POST(new Request("http://localhost/api/voice", { method: "POST", body: JSON.stringify(body), headers: { authorization: "Bearer k", "sec-fetch-site": "same-origin", ...headers } }) as never);

  it("gives back sound and sends the key only to the gateway", async () => {
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => json({ audio: Buffer.from("sound").toString("base64") }));
    vi.stubGlobal("fetch", fetch);
    const reply = await ask({ text: "Hello.", who: "agent" });
    expect(await reply.text()).toBe("sound");
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(["https://ai-gateway.vercel.sh/v4/ai/speech-model"]);
  });

  it("turns away other sites, missing keys and odd bodies without calling out", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await ask({ text: "Hi", who: "agent" }, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await ask({ text: "Hi", who: "agent" }, { authorization: "" })).status).toBe(401);
    for (const body of [null, {}, { text: "", who: "agent" }, { text: "x".repeat(601), who: "agent" }, { text: "Hi", who: "toString" }]) expect((await ask(body)).status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("passes on the gateway's refusal", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, 402)));
    expect((await ask({ text: "Hello.", who: "agent" })).status).toBe(402);
  });
});
