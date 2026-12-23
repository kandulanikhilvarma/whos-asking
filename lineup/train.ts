/**
 * node lineup/train.ts   trains core/head.json, the small layer that turns sentence vectors into tactics.
 *
 * Learns from: phrases.ts, ordinary sentences from public genuine calls, and genuine lines of spent calls.
 * Settings are picked by leaving out one scenario of the spent calls at a time, so no call is judged by a
 * head that learned from its own scenario.
 * Never sees: calls-held.ts, or any public test call.
 */
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { hints, scores, units, type Head } from "../core/meaning.ts";
import { TACTICS, TACTIC } from "../core/tactics.ts";
import { CALLS } from "./calls.ts";
import { ROUND1_CALLS } from "./calls-round1.ts";
import { embed } from "./embed.ts";
import { publicCalls } from "./external.ts";
import { NEUTRAL, PHRASES } from "./phrases.ts";
import { runCall, score, type Scorable } from "./score.ts";

const IDS = TACTICS.map((t) => t.id);
const DIM = 384;
const STEPS = 160;

/** One training row: 1 where the tactic is present, and how much the row matters for each tactic. */
interface Job { x: Float32Array; yes: Int8Array; importance: Float32Array; n: number; l2: number }

function fit({ x, yes, importance, n, l2 }: Job): Head["tactics"] {
  const out = {} as Head["tactics"];
  IDS.forEach((id, k) => {
    let positives = 0;
    for (let i = 0; i < n; i++) if (yes[i] === k) positives++;
    const weight = new Float64Array(n);
    let total = 0;
    for (let i = 0; i < n; i++) total += weight[i] = yes[i] === k ? 100 / positives : yes[i]! >= 0 ? 0.05 : importance[i]!;
    const w = new Float64Array(DIM), vel = new Float64Array(DIM), g = new Float64Array(DIM);
    let b = 0, vb = 0;
    for (let step = 0; step < STEPS; step++) {
      g.fill(0);
      let gb = 0;
      for (let i = 0; i < n; i++) {
        const o = i * DIM;
        let z = b;
        for (let d = 0; d < DIM; d++) z += w[d]! * x[o + d]!;
        const e = (weight[i]! * (1 / (1 + Math.exp(-z)) - (yes[i] === k ? 1 : 0))) / total;
        gb += e;
        for (let d = 0; d < DIM; d++) g[d]! += e * x[o + d]!;
      }
      for (let d = 0; d < DIM; d++) {
        vel[d] = 0.9 * vel[d]! + g[d]! + l2 * w[d]!;
        w[d]! -= 8 * vel[d]!;
      }
      vb = 0.9 * vb + gb;
      b -= 8 * vb;
    }
    out[id] = { w: Array.from(w, (v) => +v.toFixed(3)), b: +b.toFixed(3) };
  });
  return out;
}

if (!isMainThread) {
  parentPort!.postMessage((workerData as Job[]).map(fit));
} else {
  await main();
}

async function inParallel(jobs: Job[]): Promise<Head["tactics"][]> {
  const lanes = Math.max(1, Math.min(4, cpus().length - 2));
  const out: Head["tactics"][] = [];
  await Promise.all(
    Array.from({ length: lanes }, (_, lane) =>
      new Promise<void>((done, fail) => {
        const mine = jobs.map((_, i) => i).filter((i) => i % lanes === lane);
        if (!mine.length) return done();
        new Worker(new URL(import.meta.url), { workerData: mine.map((i) => jobs[i]) })
          .once("message", (heads: Head["tactics"][]) => {
            mine.forEach((i, j) => (out[i] = heads[j]!));
            done();
          })
          .once("error", fail);
      }),
    ),
  );
  return out;
}

async function main() {
  const callerUnits = (calls: readonly Scorable[]) => [
    ...new Set(calls.flatMap((c) => c.lines.filter((l) => l.who === "caller").flatMap((l) => units(l.text)))),
  ];
  const pub = await publicCalls("scam-dialogue", "train");
  const dev = pub.filter((_, i) => i % 5 === 0);
  const learn = pub.filter((c, i) => i % 5 !== 0 && c.kind === "genuine");
  const every = (xs: string[], n: number) => xs.filter((_, i) => i % Math.max(1, Math.ceil(xs.length / n)) === 0);
  const ordinary = every(callerUnits(learn).filter((t) => t.length < 200), 2000);
  const devOrdinary = callerUnits(dev.filter((c) => c.kind === "genuine"));

  const spent = [...ROUND1_CALLS, ...CALLS];
  const scenarios = [...new Set(spent.map((c) => c.scenario))];
  const vec = await embed([...IDS.flatMap((id) => PHRASES[id]), ...NEUTRAL, ...ordinary, ...callerUnits(spent), ...callerUnits(dev)]);

  const job = (leaveOut: string | null, l2: number): Job => {
    const rows = [
      ...IDS.flatMap((id, k) => PHRASES[id].map((text) => ({ text, yes: k, importance: 0 }))),
      ...NEUTRAL.map((text) => ({ text, yes: -1, importance: 0.5 })),
      ...ordinary.map((text) => ({ text, yes: -1, importance: 0.1 })),
      ...callerUnits(spent.filter((c) => c.kind === "genuine" && c.scenario !== leaveOut)).map((text) => ({ text, yes: -1, importance: 0.5 })),
    ];
    const x = new Float32Array(new SharedArrayBuffer(rows.length * DIM * 4));
    rows.forEach((r, i) => x.set(vec.get(r.text)!, i * DIM));
    return { x, yes: Int8Array.from(rows, (r) => r.yes), importance: Float32Array.from(rows, (r) => r.importance), n: rows.length, l2 };
  };

  /** At least the given height, and higher where more than one in a thousand ordinary public sentences would pass. */
  const marksFor = (tactics: Head["tactics"], floor: { ask: number; strong: number; weak: number }): Head["marks"] => {
    const all = devOrdinary.map((t) => scores(vec.get(t)!, { tactics, marks: {} as Head["marks"] }));
    return Object.fromEntries(
      IDS.map((id) => {
        const sorted = all.map((s) => s[id]).sort((a, b) => b - a);
        return [id, +Math.max(floor[TACTIC[id].kind as keyof typeof floor], sorted[Math.floor(sorted.length * 0.001)]!).toFixed(3)];
      }),
    ) as Head["marks"];
  };
  const listen = (calls: readonly Scorable[], h: Head) =>
    Promise.all(calls.map((c) => runCall("listener", c, (turns) => {
      const u = units(turns.at(-1)!.text);
      return hints(u, u.map((t) => vec.get(t)!), h);
    })));

  const folds = [...scenarios, null];
  const fitted = await inParallel(folds.map((s) => job(s, 0.0005)));
  const pct = (a: number, b: number) => `${Math.round((100 * a) / b)}%`;
  let best: { value: number; head: Head } | null = null;
  for (const ask of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9])
      for (const strong of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
        const heads = fitted.map((tactics) => ({ tactics, marks: marksFor(tactics, { ask, strong, weak: 1 }) }));
        const s = score((await Promise.all(scenarios.map((name, f) => listen(spent.filter((c) => c.scenario === name), heads[f]!)))).flat());
        const p = score(await listen(dev, heads.at(-1)!));
        // A wrong "hang up" costs three times a wrong "slow down".
        const value =
          s.warnedBefore / s.scams + (0.5 * s.toldToHangUp) / s.scams + (0.5 * p.warnedEver) / p.scams -
          (3 * s.genuineHungUp + s.genuineSlowed) / s.genuine - (0.5 * (3 * p.genuineHungUp + p.genuineSlowed)) / p.genuine;
        console.log(
          `${best === null || value > best.value ? "*" : " "} ask ${ask} strong ${strong} | spent, scenario left out: early ${s.warnedBefore}/${s.scams} in time ${s.warnedInTime} hang up ${s.toldToHangUp} | genuine slowed ${s.genuineSlowed}/${s.genuine} hung ${s.genuineHungUp}` +
            ` | public dev: warned ${pct(p.warnedEver, p.scams)} slowed ${pct(p.genuineSlowed, p.genuine)} hung ${pct(p.genuineHungUp, p.genuine)}`,
        );
        if (best === null || value > best.value) best = { value, head: heads.at(-1)! };
      }
  writeFileSync(new URL("../core/head.json", import.meta.url), JSON.stringify(best!.head) + "\n");
  console.log("wrote core/head.json", JSON.stringify(best!.head.marks));
}
