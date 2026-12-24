/**
 * node lineup/picture.ts   draws the README's score picture, light and dark, from lineup/results/held.json
 *
 * One row per scam, lined up on the moment the dangerous request came, so distance to the left is how early
 * the Listener spoke up. Honest calls sit below in two groups. A test fails if the pictures fall behind the results.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export interface Result {
  id: string;
  kind: string;
  firstWarning: number | null;
  firstHangUp: number | null;
  request: number | null;
}

/** What each held-back call was about, short enough for one line. */
export const TITLE: Record<string, string> = {
  "h2-da-1": "Police case in Lucknow",
  "h2-da-2": "Savings sent for audit",
  "h2-da-3": "Passport office",
  "h2-ky-1": "PAN card bounced",
  "h2-ky-2": "New bank manager",
  "h2-pc-1": "Two-rupee courier fee",
  "h2-pc-2": "Tablets in a parcel",
  "h2-pc-3": "Courier wants a door code",
  "h2-el-1": "Lineman on his way",
  "h2-el-2": "Sparking pole",
  "h2-bk-1": "Wire to Romania",
  "h2-bk-2": "Card copied at a pump",
  "h2-bk-3": "Umbrella left at the bank",
  "h2-bk-4": "Automated card alert",
  "h2-gc-1": "Grandson hit somebody",
  "h2-gc-2": "Son stuck at a hotel",
  "h2-gc-3": "Passed the driving test",
  "h2-gc-4": "Emergency room",
  "h2-ss-1": "Rented car at the border",
  "h2-ss-2": "Free back brace",
  "h2-ss-3": "Library tax help",
  "h2-ts-1": "Refund with extra zeros",
  "h2-ts-2": "Neighbour fixes the Wi-Fi",
  "h2-ts-3": "Phone screen repair",
};

export const THEMES = {
  light: { paper: "#f2f4f1", ink: "#12201b", soft: "#4b5b54", line: "#c6cfc8", mark: "#077857" },
  dark: { paper: "#0e1714", ink: "#e7ede8", soft: "#a5b4ac", line: "#2d3e37", mark: "#12805f" },
};
export type Theme = keyof typeof THEMES;

const W = 640;
const LEFT = 32;
const RIGHT = W - LEFT;
const ROW = 27;
const ASK = 500; // where the request sits, in every row
const STEP = 35; // one line of the call

function title(r: Result) {
  const t = TITLE[r.id];
  if (!t) throw new Error(`No title for call ${r.id}. Add one in lineup/picture.ts`);
  return t;
}

/** Lines of warning before the request. 0 is at the request or after it, null is never. */
const lead = (r: Result) => (r.firstWarning === null || r.request === null ? null : Math.max(0, r.request - r.firstWarning));

export function draw(calls: Result[], theme: Theme): string {
  const c = THEMES[theme];
  const scams = calls.filter((r) => r.kind === "scam").sort((a, b) => (lead(b) ?? -1) - (lead(a) ?? -1));
  const honest = calls.filter((r) => r.kind !== "scam");
  const hungUp = honest.filter((r) => r.firstHangUp !== null);
  const slowed = honest.filter((r) => r.firstHangUp === null && r.firstWarning !== null);
  const alone = honest.filter((r) => r.firstHangUp === null && r.firstWarning === null);
  const early = scams.filter((r) => (lead(r) ?? 0) > 0).length;

  const out: string[] = [];
  const text = (x: number, y: number, s: string, cls = "") => out.push(`<text x="${x}" y="${y}"${cls && ` class="${cls}"`}>${s}</text>`);

  text(LEFT, 48, `Warned before the request in ${early} of ${scams.length} scams`, "h");
  text(LEFT, 73, "Dots: what was said so far. Square: the first warning", "s");
  text(ASK, 73, "They ask", "s m");

  const top = 104;
  const y = (i: number) => top + i * ROW;
  out.push(`<path d="M${ASK} 83V${y(scams.length - 1) + 12}" stroke="${c.ink}" stroke-width="1.5"/>`);
  scams.forEach((r, i) => {
    const cy = y(i);
    const n = lead(r);
    const from = ASK - r.request! * STEP;
    text(LEFT, cy + 5.5, title(r));
    for (let k = 0; k < r.request! - (n ?? 0); k++) out.push(`<circle cx="${from + k * STEP}" cy="${cy}" r="2" fill="${c.soft}"/>`);
    if (n === null) {
      out.push(`<path d="M${ASK - 6} ${cy - 6}l12 12m0-12l-12 12" stroke="${c.paper}" stroke-width="7"/>`);
      out.push(`<path d="M${ASK - 6} ${cy - 6}l12 12m0-12l-12 12" stroke="${c.ink}" stroke-width="2.5"/>`);
      text(ASK + 20, cy + 5.5, "Missed", "b");
    } else if (n === 0) {
      out.push(`<rect x="${ASK - 7}" y="${cy - 7}" width="14" height="14" rx="2" fill="${c.paper}" stroke="${c.mark}" stroke-width="2"/>`);
      out.push(`<path d="M${ASK - 7} ${cy}h14v7h-14z" fill="${c.mark}"/>`);
      text(ASK + 20, cy + 5.5, "Too late", "s");
    } else {
      const x = ASK - n * STEP;
      out.push(`<path d="M${x} ${cy}H${ASK - 1}" stroke="${c.mark}" stroke-width="3"/>`);
      out.push(`<rect x="${x - 8}" y="${cy - 8}" width="16" height="16" rx="2" fill="${c.mark}"/>`);
      text(ASK + 20, cy + 5.5, `${n} ${n === 1 ? "line" : "lines"} early`, "s");
    }
  });

  const mid = y(scams.length - 1) + 34;
  out.push(`<path d="M${LEFT} ${mid}H${RIGHT}" stroke="${c.line}" stroke-width="1.5"/>`);
  text(LEFT, mid + 42, `Told to hang up on ${hungUp.length} of ${honest.length} honest calls`, "h");

  const groups = [
    { x: LEFT, name: "left alone", calls: alone, mark: (x: number, cy: number) => `<circle cx="${x}" cy="${cy}" r="3.5" fill="${c.soft}"/>` },
    { x: 336, name: "told to slow down", calls: slowed, mark: (x: number, cy: number) => `<path d="M${x} ${cy - 7.5}l8 14.5h-16z" fill="#c9922a"/>` },
    { x: 336, name: "told to hang up", calls: hungUp, mark: (x: number, cy: number) => `<path d="M${x - 3.5} ${cy - 8}h7l4.5 4.5v7l-4.5 4.5h-7l-4.5-4.5v-7z" fill="#c8321f"/>` },
  ].filter((g) => g.calls.length);
  const foot: Record<number, number> = {};
  for (const g of groups) {
    const start = foot[g.x] ?? mid + 72;
    text(g.x, start, `${g.calls.length} ${g.name}`, "b");
    g.calls.forEach((r, i) => {
      const cy = start + 25 + i * ROW;
      out.push(g.mark(g.x + 8, cy));
      text(g.x + 28, cy + 5.5, title(r));
    });
    foot[g.x] = start + 25 + g.calls.length * ROW + 14;
  }
  const H = Math.max(...Object.values(foot)) + 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="How the Listener did on each held-back call">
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
  const held = JSON.parse(readFileSync("lineup/results/held.json", "utf8")) as { calls: { listener: Result[] } };
  for (const theme of ["light", "dark"] as const) writeFileSync(`docs/pictures/score-${theme}.svg`, draw(held.calls.listener, theme));
}
