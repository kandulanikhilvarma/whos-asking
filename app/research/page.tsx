import type { Metadata } from "next";
import { Finder } from "@/components/site/Finder";
import { From, SOURCES } from "@/components/site/Source";
import css from "@/components/site/site.module.css";

export const metadata: Metadata = {
  title: "Research",
  description: "What we read before building, what each finding changed, and every source.",
};

const CHANGED: { found: React.ReactNode; so: string }[] = [
  {
    found: (
      <>
        Fake-voice detectors <From id="2508.10949">lost 43% of their performance</From> on more realistic recordings, and people <From id="2602.20061">did worse than guessing</From>.
      </>
    ),
    so: "We never show a “this voice is fake” verdict. The agents watch what the caller asks for.",
  },
  {
    found: (
      <>
        Hints that explain themselves <From id="2604.23973">beat keyword alerts</From> in a study with 30 people.
      </>
    ),
    so: "Every warning shows the caller's own words and one sentence of reason.",
  },
  {
    found: (
      <>
        Scores fall when <From id="2609.18748">honest calls resemble scams</From>.
      </>
    ),
    so: "Nearly half of our test calls are honest ones written to sound suspicious.",
  },
  {
    found: (
      <>
        In a survey of US adults, up to 36% <From id="2607.09970">would or might go along</From> with an AI call from a relative in distress.
      </>
    ),
    so: "The Verifier asks for a word agreed in advance, then has you call back.",
  },
  {
    found: (
      <>
        Practice helps, and a trial with 3,000 people in India <From id="2503.12341">checked again after 21 days</From>.
      </>
    ),
    so: "The Sparring partner is one of the six, for days when nothing is wrong.",
  },
  {
    found: (
      <>
        In 68% of Reddit posts that described a reaction, <From id="2611.24899">the older adult resisted or stayed involved</From>.
      </>
    ),
    so: "The agents talk to you as a colleague would. Telling family is always your choice.",
  },
  {
    found: (
      <>
        People in the US reported losing <From id="ftc-2025">$3.5 billion to imposter scams</From> in 2025.
      </>
    ),
    so: "We started with callers who pretend to be someone, and left other kinds of fraud for later.",
  },
];

export default function Research() {
  return (
    <div className="wrap">
      <header className={css.top}>
        <h1>What the evidence says</h1>
        <p className={css.lead}>
          The {SOURCES.length} papers, reports and products that shaped this project. Most of the papers are preprints, so other researchers may not have checked
          them yet.
        </p>
      </header>

      <section className={css.topic}>
        <h2>What it changed</h2>
        <dl className={css.changed}>
          {CHANGED.map((c) => (
            <div key={c.so}>
              <dt>{c.found}</dt>
              <dd>{c.so}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={css.topic}>
        <h2>Every source</h2>
        <Finder sources={SOURCES} />
      </section>
    </div>
  );
}
