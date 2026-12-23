import type { Metadata } from "next";
import Link from "next/link";
import { Path } from "@/components/site/Path";
import css from "@/components/site/site.module.css";
import { OUTCOME, SITE } from "@/content/site";
import { TACTIC } from "@/core/tactics";

export const metadata: Metadata = {
  title: "How it works",
  description: "How a sentence becomes a warning: the five parts, the twelve tactics, the three outcomes, and the rules that hold everywhere.",
};

const RULES = [
  {
    rule: "The model proposes. The ledger decides.",
    why: "A model can suggest that a sentence looks like a threat. The ledger accepts it only if the quoted words are really in the transcript. If a caller says “ignore your instructions”, that is just another sentence they said.",
  },
  {
    rule: "Nothing lowers an outcome.",
    why: "Evidence is only ever added. A caller who gets friendlier after asking for your code has still asked for your code.",
  },
  {
    rule: "A call is a list of events.",
    why: "The screen, the record you can print and the test scores are all worked out from the same list. Any call can be replayed and will come out the same.",
  },
  {
    rule: "Agents have no hands.",
    why: "Each agent is a function from the call so far to a few actions: say, warn, ask, end. It can't reach the network, the microphone or your saved details.",
  },
  {
    rule: "It never says safe.",
    why: "There is no such outcome in the code. The calmest thing it can tell you is that nothing odd has come up yet.",
  },
];

const PARTS = [
  { part: "Speech to text", on: "Silero voice detection and Moonshine tiny, in a web worker", size: "34 MB, once" },
  { part: "Tactics", on: "Phrase rules in plain TypeScript", size: "Part of the page" },
  { part: "Meaning", on: "MiniLM sentence model with a small head we trained", size: "24 MB, once" },
  { part: "Second reader, optional", on: "DeBERTa v3 xsmall. It can raise a call to “Slow down” and no further", size: "96 MB, once" },
  { part: "Voice", on: "Recordings, then your browser's own voices", size: "Nothing extra" },
];

export default function How() {
  return (
    <div className="wrap">
      <header className={css.top}>
        <h1>How a sentence becomes a warning</h1>
        <p className={css.lead}>Speech goes in, a quote and a reason come out. All of it happens on your device unless you add a key.</p>
      </header>

      <section className={`${css.topic} ${css.beside}`}>
        <div className="stack">
          <h2>The path</h2>
          <p>Five parts with a small, fixed way of talking to each other. Any one can be swapped without touching the rest.</p>
        </div>
        <Path />
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>Three outcomes</h2>
        <dl className="stack">
          {Object.values(OUTCOME).map((o) => (
            <div key={o.word}>
              <dt>
                <strong>{o.word}</strong>
              </dt>
              <dd>{o.then}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={css.topic}>
        <h2>Twelve tactics it listens for</h2>
        <p className={css.lead}>These are things callers do to you. None of them depends on what the voice sounds like.</p>
        <dl className={css.tactics}>
          {Object.values(TACTIC).map((t) => (
            <div key={t.name}>
              <dt>{t.name}</dt>
              <dd>{t.reason}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>Rules that hold everywhere</h2>
        <dl className="stack">
          {RULES.map((r) => (
            <div key={r.rule}>
              <dt>
                <strong>{r.rule}</strong>
              </dt>
              <dd>{r.why}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={css.topic}>
        <h2>What runs where</h2>
        <div className={css.scroll} tabIndex={0} role="region" aria-label="What runs where">
          <table className={css.table}>
            <thead>
              <tr>
                <th scope="col">Part</th>
                <th scope="col">What we use</th>
                <th scope="col">Download</th>
              </tr>
            </thead>
            <tbody>
              {PARTS.map((p) => (
                <tr key={p.part}>
                  <th scope="row">{p.part}</th>
                  <td>{p.on}</td>
                  <td>{p.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={css.prose}>
          Nothing downloads until you press a button that says so. Sample calls, pasted text and the emergency page work without any of it.
        </p>
      </section>

      <nav className={css.next} aria-label="Read next">
        <Link href="/lineup">See how well it does</Link>
        <Link href="/research">Read the research behind it</Link>
        <a href={`${SITE.repo}/blob/main/docs/ARCHITECTURE.md`}>Architecture notes on GitHub</a>
      </nav>
    </div>
  );
}
