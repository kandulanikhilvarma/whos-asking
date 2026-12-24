/** Takes the README's screenshots. Needs the site running: SITE=http://localhost:3100 npm run readme */
import { chromium, type Browser, type Locator } from "@playwright/test";
import sharp from "sharp";
import { SAMPLES } from "../content/samples.ts";

const SITE = process.env.SITE ?? "http://localhost:3100";
const OUT = "docs/pictures";
const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];

const said = SAMPLES.find((s) => s.id === "power-cut")!
  .lines.map((l) => (l.who === "user" ? `Me: ${l.text}` : l.text))
  .join("\n");

async function open(browser: Browser, colorScheme: Theme, width: number, height: number) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme, reducedMotion: "reduce" });
  return {
    page,
    async go(path: string) {
      await page.goto(SITE + path, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: "nextjs-portal{display:none}" }); // the badge `next dev` adds
      await page.evaluate(() => document.fonts.ready);
    },
  };
}

async function shots(browser: Browser, theme: Theme) {
  const desk = await open(browser, theme, 1200, 900);
  await desk.go("/try?agent=listener");
  await desk.page.locator("#said").fill(said);
  await desk.page.getByRole("button", { name: "Check this text" }).click();
  await desk.page.getByRole("status").filter({ hasText: "Hang up and call back" }).waitFor();
  await sharp(await desk.page.screenshot()).resize(1600).webp({ quality: 82, effort: 6 }).toFile(`${OUT}/desk-${theme}.webp`);

  const { page, go } = await open(browser, theme, 390, 844);
  const from = async (place: Locator) => {
    await place.evaluate((el) => {
      const header = document.querySelector("header")!.offsetHeight; // it stays put while the page scrolls
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - header - 20);
    });
    return page.screenshot();
  };
  await go("/now");
  for (const want of ["Money, gift cards or a payment", "To stay on the line"]) await page.getByRole("button", { name: want }).click();
  const taps = await from(page.getByRole("heading", { level: 1 }));
  const answer = await from(page.getByRole("status").filter({ hasText: "Hang up and call back" }));
  await go("/card");
  const card = await from(page.getByRole("article", { name: "The card" }));
  await strip([taps, answer, card], theme);
}

/** Three phone screens side by side, each in a thin frame, on nothing. */
async function strip(screens: Buffer[], theme: Theme) {
  const [w, h, gap] = [500, 1082, 40];
  const line = theme === "light" ? "#c6cfc8" : "#2d3e37";
  const frame = Buffer.from(`<svg width="${w}" height="${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="none" stroke="${line}" stroke-width="2"/></svg>`);
  const cut = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="5"/></svg>`);
  const input = await Promise.all(
    screens.map((s) => sharp(s).resize(w, h).composite([{ input: frame }, { input: cut, blend: "dest-in" }]).png().toBuffer()),
  );
  await sharp({ create: { width: w * 3 + gap * 2, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(input.map((i, n) => ({ input: i, left: n * (w + gap), top: 0 })))
    .webp({ quality: 82, effort: 6 })
    .toFile(`${OUT}/phone-${theme}.webp`);
}

const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(THEMES.map((t) => shots(browser, t)));
await browser.close();
