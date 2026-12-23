/** Draws the call at the top of the README from what the agents really do: node --experimental-transform-types scripts/readme-call.ts */
import { writeFileSync } from "node:fs";
import { SAMPLES } from "../content/samples.ts";
import { begin, hear } from "../core/agents.ts";
import { replay } from "../core/ledger.ts";

const sample = SAMPLES.find((s) => s.id === "power-cut")!;
let log = begin("interrupter", sample.region);
sample.lines.forEach((line, i) => (log = hear(log, { ...line, at: i + 1 })));

const all = replay(log);
const SHOWN = ["disconnected tonight", "pay ten rupees", "who's asking"];
const turns = SHOWN.map((words) => all.turns.find((t) => t.who !== "user" && t.text.includes(words))!);
const outcomeAfter = (id: number) => replay(log.slice(0, log.findIndex((e) => e.type === "turn" && e.turn.id > id))).outcome;
if (all.turns[0]!.text === "" || outcomeAfter(turns[0]!.id) !== "slow-down" || outcomeAfter(turns[1]!.id) !== "hang-up") throw new Error("The sample call changed. Draw it again by hand.");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const wrap = (text: string, most = 58) =>
  text.split(" ").reduce<string[]>((rows, word) => {
    const last = rows.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= most) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
    return rows;
  }, []);

function draw(c: Record<"paper" | "ink" | "soft" | "line" | "agent" | "light", string>): string {
  const at = [1, 4, 6.2];
  let y = 236;
  const lines = turns.map((t, i) => {
    const quotes = all.evidence.filter((e) => e.turnId === t.id).map((e) => e.quote);
    // A quote is underlined word by word, so it can run over the end of a row.
    const marked = new Set<number>();
    for (const q of quotes) for (let k = t.text.indexOf(q), end = k + q.length; k < end; k++) marked.add(k);
    let from = 0;
    const rows = wrap(t.text).map((row) => {
      let out = "";
      for (let k = 0, on = false; k <= row.length; k++) {
        const now = k < row.length && marked.has(from + k);
        if (now !== on) out += now ? '<tspan class="q">' : "</tspan>";
        on = now;
        if (k < row.length) out += esc(row[k]!);
      }
      from += row.length + 1;
      return `<text x="32" y="${(y += 27)}"${t.who === "agent" ? ' class="a"' : ""}>${out}</text>`;
    });
    const label = `<text x="32" y="${y - rows.length * 27}" class="w">${t.who === "agent" ? "The Interrupter" : "Caller"}</text>`;
    y += 44;
    return `<g class="in" style="animation-delay:${at[i]}s">${label}${rows.join("")}</g>`;
  });
  const height = y - 14;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${height}" role="img" aria-label="A scam call, and the Interrupter stopping it">
<style>
text{font:19px "Schibsted Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif;fill:${c.ink}}
.w{font-size:15px;font-weight:600;fill:${c.soft}}.a{fill:${c.agent};font-weight:600}.o{font-size:34px;font-weight:700;letter-spacing:-.02em}
.q{font-weight:700;text-decoration:underline;text-decoration-color:#c9922a;text-decoration-thickness:3px;text-underline-offset:4px}
.one,.two{opacity:0}.leaf{transform-origin:46px 0}
@media (prefers-reduced-motion:no-preference){
.in{animation:in .4s both}
.one{animation:out .01s 2.2s both}.two{animation:mid 3s 2.2s both}.three{animation:in .01s 5.2s both}
.leaf{animation:shut 5.4s both}.chain{animation:mid 3s 2.2s both}}
@keyframes in{from{opacity:0}to{opacity:1}}@keyframes out{from{opacity:1}to{opacity:0}}
@keyframes mid{0%{opacity:0}1%,99%{opacity:1}100%{opacity:0}}
@keyframes shut{0%,40%{transform:scaleX(.45)}47%,95%{transform:scaleX(.82)}100%{transform:scaleX(1)}}
</style>
<rect x=".75" y=".75" width="638.5" height="${height - 1.5}" rx="3" fill="${c.paper}" stroke="${c.line}" stroke-width="1.5"/>
<rect x="39" y="33" width="104" height="157" fill="${c.light}" stroke="${c.line}" stroke-width="2"/>
<g class="leaf"><rect x="46" y="40" width="90" height="150" fill="#0f5b45"/><g fill="none" stroke="#2b8a6e" stroke-width="1.5"><rect x="55" y="50" width="32" height="54"/><rect x="95" y="50" width="32" height="54"/><rect x="55" y="118" width="32" height="60"/><rect x="95" y="118" width="32" height="60"/></g><circle cx="91" cy="66" r="3" fill="#d6a94a"/><circle cx="128" cy="111" r="4.5" fill="#d6a94a"/></g>
<path class="chain" opacity="0" d="M114 88q14 12 28 0" fill="none" stroke="#b8892b" stroke-width="3" stroke-dasharray="4 2.5"/>
<text x="176" y="112" class="o one">Nothing odd yet</text><text x="176" y="112" class="o two">Slow down</text>
<g class="three"><rect x="164" y="74" width="414" height="56" rx="3" fill="#c8321f"/><text x="180" y="113" class="o" style="fill:#fff">Hang up and call back</text></g>
<path d="M32 212H608" stroke="${c.line}" stroke-width="1.5"/>
${lines.join("\n")}
</svg>
`;
}

writeFileSync("docs/pictures/call-light.svg", draw({ paper: "#f2f4f1", ink: "#12201b", soft: "#4b5b54", line: "#c6cfc8", agent: "#0f5b45", light: "#f6d98c" }));
writeFileSync("docs/pictures/call-dark.svg", draw({ paper: "#0e1714", ink: "#e7ede8", soft: "#a5b4ac", line: "#2d3e37", agent: "#8fd6bb", light: "#f6d98c" }));
