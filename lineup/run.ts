/**
 * node lineup/run.ts <set>...   scores the agents on one or more sets of calls
 *
 *   spent       the calls that rules and marks were set on
 *   held        the round-two calls that were kept back
 *   dialogue    public, machine-written calls
 *   agents      public, two chatbots talking
 *   youtube     public, real scam calls posted by people who bait scammers
 *
 * Each set writes lineup/results/<set>.json, which the site reads. Sets can run at the same time.
 */
import { writeFileSync } from "node:fs";
import { hunch, premise } from "../core/hunch.ts";
import { hints, units } from "../core/meaning.ts";
import { CALLS } from "./calls.ts";
import { HELD_CALLS } from "./calls-held.ts";
import { ROUND1_CALLS } from "./calls-round1.ts";
import { embed } from "./embed.ts";
import { publicCalls } from "./external.ts";
import { judge, keepScores } from "./judge.ts";
import { SCORED, runCall, runKeywords, score, type CallResult, type Hints, type Scorable } from "./score.ts";

interface Set_ { about: string; marked: boolean; calls: () => Promise<readonly Scorable[]> }

const half = <T,>(xs: T[]) => xs.filter((_, i) => i % 2 === 0);
const SETS: Record<string, Set_> = {
  spent: { about: "64 calls we wrote and then used to set the rules and marks. Read these as practice.", marked: true, calls: async () => [...CALLS, ...ROUND1_CALLS] },
  held: { about: "24 calls we wrote and kept back while rules and marks were set. The first attempt, without the second model, caught 3 of 13 early here (the 'sentences' row). The second model was added after that, with its cutoff set on other calls.", marked: true, calls: async () => HELD_CALLS },
  dialogue: { about: "160 machine-written public calls. Genuine calls from the separate training half helped train the sentence layer.", marked: false, calls: async () => half(await publicCalls("scam-dialogue", "test")) },
  agents: { about: "160 public calls between two chatbots. Nothing from this set was used in training.", marked: false, calls: async () => half(await publicCalls("multi-agent-scam-conversation", "test")) },
  youtube: { about: "20 transcripts of real scam calls, posted by people who bait scammers. Scams only.", marked: false, calls: () => publicCalls("youtube-scam-conversations", "train") },
};

async function run(name: string, { about, marked, calls: load }: Set_) {
  const calls = await load();
  const vec = await embed(calls.flatMap((c) => c.lines.filter((l) => l.who === "caller").flatMap((l) => units(l.text))), marked);
  const sentences: Hints = (turns) => {
    const u = units(turns.at(-1)!.text);
    return hints(u, u.map((t) => vec.get(t)!));
  };
  const both: Hints = async (turns) => [...(await sentences(turns)), ...hunch(turns.at(-1)!.text, await judge(premise(turns)))];
  const all = async (agent: (typeof SCORED)[number], h?: Hints) => {
    const out: CallResult[] = [];
    for (const c of calls) out.push(await runCall(agent, c, h));
    return out;
  };

  const rows: Record<string, CallResult[]> = {
    keywords: calls.map(runKeywords),
    rules: await all("listener"),
    sentences: await all("listener", sentences),
  };
  // Public calls are long, and every agent there would hear nearly the same thing.
  for (const agent of marked ? SCORED : (["listener"] as const)) rows[agent] = await all(agent, both);
  if (marked) keepScores();

  const scores = Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, score(r)]));
  console.log(`\n${name}: ${about}`);
  console.table(
    Object.fromEntries(
      Object.entries(scores).map(([k, s]) => [
        k,
        {
          ...(marked
            ? { "warned before": `${s.warnedBefore}/${s.scams}`, "warned in time": `${s.warnedInTime}/${s.scams}`, "hang up in time": `${s.toldToHangUp}/${s.scams}` }
            : { "warned at all": `${s.warnedEver}/${s.scams}`, "told to hang up": `${s.hungUpEver}/${s.scams}` }),
          "genuine slowed": `${s.genuineSlowed}/${s.genuine}`,
          "genuine hung up": `${s.genuineHungUp}/${s.genuine}`,
        },
      ]),
    ),
  );
  if (marked) console.log("listener missed:", scores.listener!.missed.join(" ") || "none");
  const out = { ranOn: new Date().toISOString().slice(0, 10), about, marked, scores, ...(marked && { calls: rows }) };
  writeFileSync(new URL(`./results/${name}.json`, import.meta.url), JSON.stringify(out, null, 1) + "\n");
}

const wanted = process.argv.slice(2);
const unknown = wanted.filter((n) => !SETS[n]);
if (!wanted.length || unknown.length) {
  console.error(`Pick from: ${Object.keys(SETS).join(" ")}`);
  process.exit(1);
}
for (const name of wanted) await run(name, SETS[name]!);
