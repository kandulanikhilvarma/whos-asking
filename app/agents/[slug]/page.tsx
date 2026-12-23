import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clip } from "@/components/site/Clip";
import { Exchange } from "@/components/site/Meet";
import { SourceItem } from "@/components/site/Source";
import css from "@/components/site/site.module.css";
import { ABOUT, ORDER } from "@/content/agents";
import { HELD, type Score } from "@/content/scores";
import { AGENTS } from "@/core/agents";
import type { AgentId } from "@/core/types";

type Props = { params: Promise<{ slug: string }> };
const isAgent = (slug: string): slug is AgentId => (ORDER as readonly string[]).includes(slug);

export const dynamicParams = false;
export const generateStaticParams = () => ORDER.map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isAgent(slug)) return {};
  return { title: AGENTS[slug].name, description: AGENTS[slug].line };
}

function Scored({ name, score }: { name: string; score: Score }) {
  return (
    <p>
      On {score.scams + score.genuine} calls kept back from tuning, the {name} warned before the dangerous request in {score.warnedBefore} of{" "}
      {score.scams} scams. It told people to slow down on {score.genuineSlowed} of {score.genuine} genuine calls and to hang up on{" "}
      {score.genuineHungUp}. <Link href="/lineup">All the scores</Link>.
    </p>
  );
}

export default async function Agent({ params }: Props) {
  const { slug } = await params;
  if (!isAgent(slug)) notFound();
  const agent = AGENTS[slug];
  const about = ABOUT[slug];
  const score = HELD[slug];
  return (
    <div className="wrap">
      <header className={css.face}>
        <div className="stack">
          <h1>{agent.name}</h1>
          <p className={css.lead}>{agent.line}</p>
          <p>{about.when}</p>
          <Link href={`/try?agent=${slug}`} className="button solid">
            Talk to the {agent.name}
          </Link>
        </div>
        <Clip shot={about.shot} alt={about.alt} className={css.clip} />
      </header>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>What it does</h2>
        <ol className={css.steps}>
          {about.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>Say one line</h2>
        <Exchange id={slug} />
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>What it won&rsquo;t do</h2>
        <p className={css.lead}>{agent.wont}</p>
      </section>

      <section className={`${css.topic} ${css.beside}`}>
        <h2>Why it works this way</h2>
        <div className="stack">
          <p>{about.why}</p>
          {score ? (
            <Scored name={agent.name} score={score} />
          ) : (
            <p>
              The lineup doesn&rsquo;t score the {agent.name}, because it {slug === "verifier" ? "is there to check a word, whatever else the caller says" : "plays the caller"}.
              Our tests check that it keeps to its own rules.
            </p>
          )}
          <h3>Read more</h3>
          <ul className={css.sources}>
            {about.sources.map((id) => (
              <SourceItem key={id} id={id} />
            ))}
          </ul>
        </div>
      </section>

      <nav className={css.next} aria-label="Other agents">
        {ORDER.filter((id) => id !== slug).map((id) => (
          <Link key={id} href={`/agents/${id}`}>
            {AGENTS[id].name}
          </Link>
        ))}
      </nav>
    </div>
  );
}
