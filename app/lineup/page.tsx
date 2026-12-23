import type { Metadata } from "next";
import Link from "next/link";
import { Marks } from "@/components/site/Marks";
import { From } from "@/components/site/Source";
import css from "@/components/site/site.module.css";
import { HELD, NAME, PUBLIC, RAN_ON, SCORED, SPENT, type Score } from "@/content/scores";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "Lineup",
  description: "Every agent against the same calls, with the misses and the false alarms left in.",
};

function Table({ caption, scores, only }: { caption: string; scores: Record<string, Score>; only?: readonly string[] }) {
  const rows = SCORED.filter((id) => scores[id] && (!only || only.includes(id)));
  const { scams, genuine } = scores[rows[0]!]!;
  return (
    <div className={css.scroll} tabIndex={0} role="region" aria-label={caption}>
      <table className={css.table}>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Agent</th>
            <th scope="col">Warned on scams, of {scams}</th>
            <th scope="col">Said hang up on scams</th>
            {genuine > 0 && <th scope="col">Slowed genuine calls, of {genuine}</th>}
            {genuine > 0 && <th scope="col">Said hang up on genuine</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((id) => {
            const s = scores[id]!;
            return (
              <tr key={id}>
                <th scope="row">{NAME[id]}</th>
                <td>{s.warnedEver}</td>
                <td>{s.hungUpEver}</td>
                {genuine > 0 && <td>{s.genuineSlowed}</td>}
                {genuine > 0 && <td>{s.genuineHungUp}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Lineup() {
  const l = HELD.listener!;
  const k = HELD.keywords!;
  const share = Math.round((100 * l.warnedBefore) / l.scams);
  return (
    <div className="wrap">
      <header className={css.top}>
        <h1>Same calls, every agent</h1>
        <p className={css.lead}>
          The Listener warned before the dangerous request on {l.warnedBefore} of {l.scams} held-back scams. That is {share}%, and our goal was 85%.
          It told nobody to hang up on a genuine caller, but it did slow down {l.genuineSlowed} of {l.genuine}.
        </p>
      </header>

      <section className={css.topic}>
        <h2>The 24 held-back calls</h2>
        <p className={css.prose}>
          Each mark is one call. We wrote these and kept them away from the rules until the rules were fixed. Nearly half are honest calls that sound like
          scams: a bank that really is calling, a school, a courier.
        </p>
        <Marks />
        <div className={css.prose}>
          <p>
            We scored this set twice. The first time, without the second reader, the sentence model warned early on only 3 of {l.scams}. We then added
            the second reader, set its cutoff on other calls, and scored again. So treat these numbers as a little kinder than a fresh test would be.
          </p>
          <p>
            The keyword list is there as a yardstick. It looks for words like &ldquo;OTP&rdquo; and &ldquo;gift card&rdquo;, warned early on {k.warnedBefore},
            and told people to hang up on {k.genuineHungUp} genuine call.
          </p>
        </div>
      </section>

      <section className={css.topic}>
        <h2>Calls other people wrote or recorded</h2>
        <p className={css.prose}>
          On machine-written calls the keyword list looks as good as anything, because those scripts use the obvious words. Here the second reader is too
          jumpy: it slows down {PUBLIC[0]!.scores.listener!.genuineSlowed} and {PUBLIC[1]!.scores.listener!.genuineSlowed} of 80 genuine calls. That is why
          it is optional, and why it can never say &ldquo;Hang up&rdquo;.
        </p>
        {PUBLIC.map((p) => (
          <Table key={p.name} caption={p.name} scores={p.scores} only={["listener", "keywords"]} />
        ))}
      </section>

      <section className={css.topic}>
        <h2>The calls we practised on</h2>
        <p className={css.prose}>The rules were set while looking at these 64, so they say little about new calls. They are here so nothing is hidden.</p>
        <Table caption="64 practice calls we wrote" scores={SPENT} />
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>How to read this</h2>
        <div className={css.prose}>
          <p>
            Written calls flatter a detector. One team tested on 10,015 real calls and <From id="2609.29528">saw precision fall apart</From> compared with
            the synthetic calls it had learned from. Another found scores drop to around 0.65 to 0.68 when <From id="2609.18748">honest calls resemble scams</From>.
          </p>
          <p>
            We scored typed words. A real call adds an accent, a bad speaker and a speech model that mishears, and we have not measured any of that.
          </p>
          <p>The Verifier and the Sparring partner aren&rsquo;t scored. One is there to check a word and the other plays the caller, so counting their warnings would tell you little.</p>
          <p>
            Last run <time dateTime={RAN_ON}>{new Date(RAN_ON).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>.
            The calls, the scorer and the results are <a href={`${SITE.repo}/tree/main/lineup`}>in the repository</a>, and one command runs them again.
          </p>
        </div>
      </section>

      <nav className={css.next} aria-label="Read next">
        <Link href="/how">How it works</Link>
        <Link href="/research">The research</Link>
        <Link href="/try">Try a call yourself</Link>
      </nav>
    </div>
  );
}
