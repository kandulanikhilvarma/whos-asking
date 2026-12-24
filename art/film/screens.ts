/**
 * Takes the product screens the film shows from the running site: its own markup and its own styles, one step of the call at a time.
 * The film never draws a screen that the site doesn't. Needs `npm run dev` or `npm start`; SITE changes the address.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const SITE = process.env.SITE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });
await page.goto(SITE, { waitUntil: "load" });
const call = page.locator("#call");
await call.getByRole("button", { name: "Start over" }).click();

const step = () =>
  call.evaluate((el) => ({
    outcome: el.querySelector("[data-outcome]:not([aria-hidden])")!.outerHTML,
    lines: el.querySelector("[role=log]")!.outerHTML,
    ledger: (el.querySelector("[aria-label='Tactics noticed']") as HTMLElement).innerHTML,
  }));
const steps = [await step()];
const next = call.getByRole("button", { name: "Next line" });
while (await next.isEnabled()) {
  await next.click();
  steps.push(await step());
}

const marks = await page.evaluate(() => {
  const table = document.querySelector("caption")!.closest("table")!;
  const row = [...table.querySelectorAll("tbody tr")].find((r) => r.querySelector("th")!.textContent === "Listener")!;
  const [scams, honest] = [...row.querySelectorAll("td")].map((td) => [...td.querySelectorAll("svg")].map((s) => s.outerHTML));
  return { scams, honest };
});
const css = await page.evaluate(async () => {
  let text = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules].map((r) => r.cssText)).join("\n");
  // The typeface goes inside the file, so the stage needs nothing from the site.
  for (const [whole, address] of [...text.matchAll(/url\("([^"]+\.woff2[^"]*)"\)/g)]) {
    const sheet = [...document.styleSheets].find((s) => [...s.cssRules].some((r) => r.cssText.includes(address!)));
    const blob = await (await fetch(new URL(address!, sheet?.href ?? location.href))).blob();
    const data = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(reader.result as string);
      reader.readAsDataURL(blob);
    });
    text = text.replace(whole, `url("${data}")`);
  }
  return text;
});
const font = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--sans"));
await browser.close();

mkdirSync("art/out/film", { recursive: true });
writeFileSync("art/out/film/screens.json", JSON.stringify({ steps, marks, css, font }));
console.log(`${steps.length} steps of the call, ${marks.scams!.length} and ${marks.honest!.length} marks, typeface ${font}`);
for (const [i, s] of steps.entries()) console.log(i, /data-outcome="([^"]+)"/.exec(s.outcome)![1], (s.lines.match(/<li/g) ?? []).length, "lines", (s.ledger.match(/<h3/g) ?? []).length, "tricks");
