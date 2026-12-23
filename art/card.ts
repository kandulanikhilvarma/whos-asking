/** Sets the name on the social picture. Needs the site running, for its typeface: SITE=http://localhost:3100 npm run card */
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(process.env.SITE ?? "http://localhost:3100");
await page.evaluate((picture) => {
  document.body.innerHTML = `<div style="position:fixed;inset:0;background:url(data:image/png;base64,${picture})">
    <p style="position:absolute;left:800px;top:64px;margin:0;max-width:none;font-size:92px;line-height:.98;letter-spacing:-.035em;font-weight:700;color:#0b1511">Who’s<br>asking?</p>
    <p style="position:absolute;left:805px;bottom:64px;margin:0;width:320px;font-size:27px;line-height:1.3;font-weight:500;color:#0b1511">Six voice agents that stand between you and a scam call.</p></div>`;
}, readFileSync("art/out/social.png").toString("base64"));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "app/opengraph-image.jpg", type: "jpeg", quality: 86 });
await browser.close();
