import { expect, test, type Page } from "@playwright/test";

/** Sounds end at once, so a sample call takes a moment and not a minute. */
const hush = (page: Page) =>
  page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      setTimeout(() => this.onended?.(new Event("ended")), 20);
      return Promise.resolve();
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: "en-US", name: "Test", voiceURI: "test", default: true, localService: true }],
        speak: (u: SpeechSynthesisUtterance) => setTimeout(() => u.onend?.(new Event("end") as SpeechSynthesisEvent), 20),
        cancel() {},
        addEventListener() {},
      },
    });
    window.SpeechSynthesisUtterance = class {
      constructor(public text: string) {}
    } as never;
  });

const pick = (page: Page, agent: string) => page.getByRole("radio", { name: new RegExp(`^${agent}`) }).check();

const CALLS = [
  ["Screener", "The school office", "Nothing odd yet"],
  ["Screener", "A parcel you never sent", "Hang up and call back"],
  ["Listener", "The electricity office, in a hurry", "Hang up and call back"],
  ["Listener", "A real bank, being careful", "Nothing odd yet"],
  ["Interrupter", "The electricity office, in a hurry", "Hang up and call back"],
  ["Verifier", "A grandson who doesn't know the word", "Hang up and call back"],
  ["Verifier", "A daughter who does", "Nothing odd yet"],
  ["Decoy", "A parcel you never sent", "Hang up and call back"],
  ["Sparring partner", "Someone being polite", "Nothing odd yet"],
  ["Sparring partner", "Someone who asks back", "Nothing odd yet"],
] as const;

for (const [agent, sample, outcome] of CALLS)
  test(`${agent}: ${sample}`, async ({ page }) => {
    await hush(page);
    await page.goto("/try");
    await pick(page, agent);
    await page.getByRole("button", { name: sample }).click();
    await expect(page.getByRole("heading", { name: agent === "Sparring partner" ? "How the practice went" : "What to do now" })).toBeVisible();
    await expect(page.getByRole("status").first()).toContainText(outcome);
    await page.getByRole("button", { name: "Start another" }).click();
    await expect(page.getByText("Who should answer?")).toBeVisible();
  });

test("pasted text is checked, quoted and never sent anywhere", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => sent.push(`${r.url()} ${r.postData() ?? ""}`));
  await page.goto("/try?agent=listener");
  await page.getByLabel(/Paste or type/).fill("This is the bank.\nMe: Hello.\nRead me the code we sent to your phone.");
  await page.getByRole("button", { name: "Check this text" }).click();
  await expect(page.getByRole("status").first()).toContainText("Hang up and call back");
  await expect(page.locator("mark").first()).toBeVisible();
  expect(sent.join("\n")).not.toMatch(/code.we.sent/i);
});

test("a typed call warns as each line arrives", async ({ page }) => {
  await hush(page);
  await page.goto("/try?agent=interrupter");
  await page.getByRole("button", { name: "Type instead" }).click();
  const line = page.getByRole("textbox", { name: "Type a line" });
  await line.fill("Hello, how are you today?");
  await line.press("Enter");
  await expect(page.getByRole("status").first()).toContainText("Nothing odd yet");
  await line.fill("Read me the code we sent to your phone.");
  await line.press("Enter");
  await expect(page.getByRole("status").first()).toContainText("Hang up and call back");
  await expect(page.getByRole("log")).toContainText(/who's asking/i);
});

test("a blocked microphone says what to do next", async ({ browser }) => {
  const page = await (await browser.newContext({ permissions: [] })).newPage();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("no", "NotAllowedError"));
    // Stands in for the models, which this test has no need to download.
    window.Worker = class {
      onmessage: ((e: { data: unknown }) => void) | null = null;
      postMessage(m: { type: string; part?: string }) {
        if (m.type === "load") setTimeout(() => this.onmessage?.({ data: { type: "ready", part: m.part } }), 10);
      }
      terminate() {}
    } as never;
  });
  await page.goto("/try");
  await page.getByRole("button", { name: /Download 34 MB and start/ }).click();
  await expect(page.getByText(/microphone is blocked/)).toBeVisible();
});

test("the family word is kept scrambled and can be deleted with everything else", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("textbox", { name: "Family word" }).fill("mango pickle");
  await page.getByRole("button", { name: "Save word" }).click();
  await expect(page.getByText("Family word saved.")).toBeVisible();
  const stored = () => page.evaluate(() => localStorage.getItem("whos-asking") ?? "");
  expect(await stored()).toContain("hash");
  expect(await stored()).not.toContain("mango");
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByText("Everything was deleted.")).toBeVisible();
  expect(await stored()).not.toContain("hash");
});

test("the emergency page answers in one tap", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /on a call now/ }).click();
  await page.getByRole("button", { name: "A code, PIN or password" }).click();
  await expect(page.getByRole("status")).toContainText("Hang up and call back");
});
