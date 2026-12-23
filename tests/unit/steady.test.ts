import { expect, test } from "vitest";
import { steady } from "../../adapters/steady.ts";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Sends each piece after its delay. A piece that never comes leaves the line open and silent. */
const line = (pieces: { after: number; text: string }[], ends = true): typeof fetch => async (_, init) =>
  new Response(
    new ReadableStream({
      async start(out) {
        init?.signal?.addEventListener("abort", () => out.error(init.signal!.reason));
        for (const { after, text } of pieces) {
          await wait(after);
          out.enqueue(new TextEncoder().encode(text));
        }
        if (ends) out.close();
      },
    }),
    { status: 206, headers: { "content-range": "bytes 0-3/4" } },
  );

test("a slow download that keeps moving arrives whole", async () => {
  const get = steady(line([1, 2, 3, 4].map((n) => ({ after: 60, text: String(n) }))), 150);
  const reply = await get("https://example.test/model");
  expect(reply.status).toBe(206);
  expect(reply.headers.get("content-range")).toBe("bytes 0-3/4");
  expect(await reply.text()).toBe("1234");
});

test("a download that goes quiet halfway fails instead of waiting forever", async () => {
  const reply = await steady(line([{ after: 0, text: "half" }], false), 50)("https://example.test/model");
  await expect(reply.text()).rejects.toThrow("went quiet");
});

test("a server that never answers fails too", async () => {
  const silent: typeof fetch = (_, init) => new Promise((_done, no) => init?.signal?.addEventListener("abort", () => no(init.signal!.reason)));
  await expect(steady(silent, 50)("https://example.test/model")).rejects.toThrow("went quiet");
});
