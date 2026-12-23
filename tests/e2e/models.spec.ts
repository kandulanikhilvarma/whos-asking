import { expect, test, chromium, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";

/** Downloads the real models, so it runs only when asked: MODELS=1 npm run e2e -- models */
test.skip(!process.env.MODELS, "set MODELS=1 to download and run the real models");
test.describe.configure({ mode: "serial", timeout: 300_000 });

const CALLER = fileURLToPath(new URL("./caller.wav", import.meta.url));
const base = process.env.SITE ?? "http://localhost:3100";

const outside = (page: Page) => {
  const seen: { url: string; method: string; body: string | null }[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && /^https?:/.test(r.url())) seen.push({ url: r.url(), method: r.method(), body: r.postData() });
  });
  return seen;
};

test("the microphone hears a scam, warns, and sends no sound or words out", async () => {
  const browser = await chromium.launch({
    channel: process.env.CI ? undefined : "chrome",
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${CALLER}`],
  });
  const page = await browser.newPage({ baseURL: base });
  const seen = outside(page);
  page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
  await page.goto("/try?agent=listener");
  const began = Date.now();
  await page.getByRole("button", { name: /Download 34 MB and start/ }).click();
  await expect(page.getByText("Listening. Words appear here")).toBeVisible({ timeout: 240_000 });
  console.log(`speech reader ready after ${((Date.now() - began) / 1000).toFixed(1)} s`);
  const listening = Date.now();
  await expect(page.getByRole("log")).toContainText(/code/i, { timeout: 60_000 });
  console.log(`first words after ${((Date.now() - listening) / 1000).toFixed(1)} s: ${await page.getByRole("log").innerText()}`);
  await expect(page.getByRole("status").first()).toContainText("Hang up and call back", { timeout: 20_000 });
  expect(seen.every((r) => r.method === "GET" && !r.body)).toBe(true);
  expect(seen.every((r) => /(^|\.)(huggingface\.co|hf\.co)$/.test(new URL(r.url).hostname))).toBe(true);
  await browser.close();
});

test("an audio file is read and checked", async ({ page }) => {
  await page.goto("/try?agent=listener");
  await page.locator("input[type=file]").setInputFiles(CALLER);
  await expect(page.getByRole("heading", { name: "What to do now" })).toBeVisible({ timeout: 240_000 });
  await expect(page.getByRole("status").first()).toContainText("Hang up and call back");
});

test("the meaning reader catches a request the phrases miss", async ({ page }) => {
  await page.goto("/try?agent=listener");
  const check = async () => {
    await page.getByLabel(/Paste or type/).fill("The judge put a gag order on this, so we can't talk about it with others.");
    await page.getByRole("button", { name: "Check this text" }).click();
    await expect(page.getByRole("heading", { name: "What to do now" })).toBeVisible();
    const said = await page.getByRole("status").first().innerText();
    await page.getByRole("button", { name: "Start another" }).click();
    return said;
  };
  console.log("rules alone:", (await check()).split("\n")[0]);
  // The first request for the runtime is never answered, and the first for the model is cut off. Both have to arrive anyway.
  let silences = 0;
  let drops = 0;
  await page.context().route(/asyncify\.wasm/, (r) => (silences++ ? r.continue() : undefined));
  await page.context().route(/model_quantized\.onnx/, (r) => (drops++ ? r.continue() : r.abort("connectionreset")));
  await page.getByText("Better ears, bigger downloads").click();
  await page.getByRole("button", { name: "Download 24 MB" }).click();
  await expect(page.getByText("Ready", { exact: true })).toBeVisible({ timeout: 240_000 });
  expect(silences).toBe(2);
  expect(drops).toBeGreaterThan(1);
  const after = await check();
  console.log("with the meaning reader:", after.split("\n")[0]);
  expect(after).not.toContain("Nothing odd yet");
});
