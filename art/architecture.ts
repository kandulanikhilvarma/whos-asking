/**
 * npm run architecture   draws the README's picture of the parts, light and dark
 *
 * Read from top to bottom, it is one line of a call: heard, checked, counted, answered. The frame is the browser,
 * and whatever sits outside it is the only thing the browser ever talks to.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AGENTS } from "../core/agents.ts";
import { THEMES, type Theme } from "../lineup/picture.ts";

const W = 640;
const L = 44;
const R = W - L;
const MID = W / 2;
const DOOR = "#0f5b45";
const CREAM = "#f2f4f1";

/** The door in its three positions, 34 by 46. */
const doors = (soft: string) => ({
  open: `<path d="M0 0h34v46H0z" fill="#f3e2b3"/><path d="M0 0l12 5v46L0 46z" fill="${DOOR}"/><circle cx="9" cy="27" r="1.8" fill="#b8892b"/>`,
  chain: `<path d="M0 0h34v46H0z" fill="#f3e2b3"/><path d="M0 0h25v46H0z" fill="${DOOR}"/><circle cx="20" cy="27" r="1.8" fill="#b8892b"/><path d="M19 14h14" stroke="#b8892b" stroke-width="3" stroke-dasharray="3 1.5"/>`,
  shut: `<path d="M0 0h34v46H0z" fill="${DOOR}"/><path d="M7 7h20v13H7zM7 26h20v13H7z" fill="none" stroke="${soft}" stroke-opacity=".55"/><circle cx="29.5" cy="23" r="1.8" fill="#b8892b"/>`,
});

export function draw(theme: Theme): string {
  const c = THEMES[theme];
  const card = theme === "light" ? "#ffffff" : "#16231e";
  const out: string[] = [];
  const text = (x: number, y: number, s: string, cls = "") => out.push(`<text x="${x}" y="${y}"${cls && ` class="${cls}"`}>${s}</text>`);
  const box = (x: number, y: number, w: number, h: number, more = "") =>
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${card}" stroke="${c.line}" stroke-width="1.5" ${more}/>`);
  const loose = `stroke-dasharray="6 5" style="stroke:${c.soft}"`;
  const arrow = (x: number, from: number, to: number, more = "") =>
    out.push(`<path d="M${x} ${from}V${to - 1}" stroke="${c.ink}" stroke-width="1.75" ${more}/><path d="M${x - 5} ${to - 7}l5 6l5 -6" fill="none" stroke="${c.ink}" stroke-width="1.75"/>`);

  text(24, 48, "One line of a call, from top to bottom", "h");
  text(24, 73, "Everything inside the frame runs in your browser", "s");

  const ways = ["Microphone", "Audio file", "Sample call", "Typed text"];
  const w = (R - L - 3 * 12) / 4;
  ways.forEach((name, i) => {
    const x = L + i * (w + 12);
    box(x, 112, w, 40);
    text(x + w / 2, 138, name, "m");
  });
  const centre = (i: number) => L + i * (w + 12) + w / 2;
  arrow(centre(0), 152, 178);
  arrow(centre(1), 152, 178);
  box(L, 178, 2 * w + 12, 62);
  text(L + 16, 204, "Speech reader", "b");
  text(L + 16, 227, "Turns sound into words", "s");
  arrow(centre(0) + (w + 12) / 2, 240, 270);
  arrow(centre(2), 152, 270);
  arrow(centre(3), 152, 270);

  out.push(`<rect x="${L}" y="270" width="${R - L}" height="42" rx="3" fill="#f3e2b3"/>`);
  out.push(`<text x="${MID}" y="297" class="m b" style="fill:#12201b">&#8220;Your power will be disconnected tonight&#8221;</text>`);

  const half = (R - L - 16) / 2;
  const right = L + half + 16;
  arrow(L + half / 2, 312, 340);
  arrow(right + half / 2, 312, 340, `stroke-dasharray="5 4"`);
  box(L, 340, half, 62);
  text(L + 16, 366, "Phrase rules", "b");
  text(L + 16, 389, "Always on, no download", "s");
  box(right, 340, half, 62, loose);
  text(right + 16, 366, "Small models", "b");
  text(right + 16, 389, "Can only point at words", "s");
  arrow(L + half / 2, 402, 430);
  arrow(right + half / 2, 402, 430, `stroke-dasharray="5 4"`);

  out.push(`<rect x="${L}" y="430" width="${R - L}" height="42" rx="3" fill="${DOOR}"/>`);
  out.push(`<text x="${MID}" y="457" class="m b" style="fill:${CREAM}">Did the caller really say that? If not, drop it</text>`);
  arrow(MID, 472, 500);

  box(L, 500, R - L, 148);
  text(L + 16, 528, "Ledger", "b");
  text(L + 16, 551, "Counts the tricks heard. The answer never goes back down", "s");
  const door = doors(CREAM);
  const third = (R - L - 32) / 3;
  const steps = [
    ["open", "Nothing", "odd yet"],
    ["chain", "Slow", "down"],
    ["shut", "Hang up and", "call back"],
  ] as const;
  steps.forEach(([look, one, two], i) => {
    const x = L + 16 + i * third;
    out.push(`<g transform="translate(${x} 580)">${door[look]}</g>`);
    text(x + 46, 600, one);
    text(x + 46, 621, two);
    if (i) out.push(`<path d="M${x - 34} 603h18m-6 -5l6 5l-6 5" fill="none" stroke="${c.ink}" stroke-width="1.75"/>`);
  });
  arrow(MID, 648, 676);

  box(L, 676, R - L, 88);
  text(L + 16, 702, "One of six agents", "b");
  const names = Object.values(AGENTS).map((a) => a.name.replace(/^The /, ""));
  text(L + 16, 726, `${names.slice(0, 4).join(", ")},`, "s");
  text(L + 16, 748, names.slice(4).join(", "), "s");
  arrow(MID, 764, 792);
  box(L, 792, R - L, 42);
  text(MID, 819, "Your screen, and a voice if you want one", "m b");

  out.unshift(`<rect x="24" y="92" width="${W - 48}" height="766" rx="3" fill="none" stroke="${c.mark}" stroke-width="3"/>`);

  text(24, 900, "Outside the frame", "h");
  const outside = [
    ["Hugging Face", "Sends the speech reader and models. Gets nothing back"],
    ["Vercel AI Gateway", "Only with your own key. Then it gets the words"],
    ["Phone route, on Twilio", "Same ledger and agents. No live call taken yet"],
  ] as const;
  outside.forEach(([name, what], i) => {
    const y = 920 + i * 72;
    box(24, y, W - 48, 60, loose);
    text(L, y + 25, name, "b");
    text(L, y + 47, what, "s");
  });
  const H = 920 + outside.length * 72 + 12;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The parts of Who's Asking, in the order a line of a call meets them">
<style>
text{font:17px "Schibsted Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif;fill:${c.ink}}
.h{font-size:23px;font-weight:700;letter-spacing:-.01em}.b{font-weight:700}.s{fill:${c.soft};font-size:16px}.m{text-anchor:middle}
</style>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="3" fill="${c.paper}" stroke="${c.line}" stroke-width="1.5"/>
${out.join("\n")}
</svg>
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const theme of ["light", "dark"] as const) writeFileSync(`docs/pictures/architecture-${theme}.svg`, draw(theme));
}
