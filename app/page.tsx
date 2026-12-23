import Link from "next/link";
import { CallShown } from "@/components/site/CallShown";
import { Film } from "@/components/site/Film";
import { Hero } from "@/components/site/Hero";
import { Marks } from "@/components/site/Marks";
import { Meet } from "@/components/site/Meet";
import { Path } from "@/components/site/Path";
import { From } from "@/components/site/Source";
import css from "@/components/site/site.module.css";
import { ORDER } from "@/content/agents";
import { HELD } from "@/content/scores";
import { SITE } from "@/content/site";

const ASKED: { q: string; a: React.ReactNode }[] = [
  {
    q: "What does it cost?",
    a: "Nothing. The agents run on your own device, so there is nothing for us to charge for. If you want more natural live voices you can add your own Vercel AI Gateway key, and Vercel bills you for what you use. The estimate is shown before you switch it on.",
  },
  {
    q: "Do you hear my calls?",
    a: (
      <>
        No. Speech is turned into text inside your browser and nothing is sent to us. The exception is a key you add yourself: then the words of the call go to Vercel and the company behind the model. <Link href="/privacy">What goes where</Link>.
      </>
    ),
  },
  {
    q: "Can it join a call on my phone?",
    a: "Not by itself. Phones don't let a website hear a call, and iPhones don't let any app do it. Put the call on speaker near a laptop, tablet or second phone, or type in what the caller says.",
  },
  {
    q: "Is it legal to listen in?",
    a: (
      <>
        It depends where you and the caller are. Some US states, California among them, want everyone on a call to agree before it is recorded, and courts are still deciding whether live transcription counts. We keep no sound, but the choice is yours to make. <Link href="/privacy#consent">More on consent</Link>.
      </>
    ),
  },
  {
    q: "What if it warns me about my real bank?",
    a: `It will, sometimes. In our held-back test the Listener told people to slow down on ${HELD.listener!.genuineSlowed} of ${HELD.listener!.genuine} genuine calls, and to hang up on ${HELD.listener!.genuineHungUp}. Slowing down costs you a call back. A real bank will still be there.`,
  },
  {
    q: "My mother won't use this.",
    a: (
      <>
        Then don&rsquo;t start here. Agree on a family word with her, and print the <Link href="/card">fridge card</Link>. Both work with no screen at all. The <Link href="/try?agent=sparring">Sparring partner</Link> is a gentle thing to do together.
      </>
    ),
  },
  {
    q: "Which languages does it understand?",
    a: "English, tuned for calls in India and the United States. We haven't tested it with strong accents or over a poor speakerphone, so read the transcript as you go. If the words are wrong, the warnings will be too.",
  },
  {
    q: "Someone is on the phone right now.",
    a: (
      <>
        Open <Link href="/now">I&rsquo;m on a call now</Link>. It needs no download and no setup.
      </>
    ),
  },
];

export default function Home() {
  const { listener } = HELD;
  return (
    <>
      <section className={css.hero}>
        <div className={css.say}>
          <h1>
            <span>Someone&rsquo;s on the line.</span> <span>Who&rsquo;s asking?</span>
          </h1>
          <p className={css.lead}>
            Six voice agents that stand between you and a scam call. They listen for the tricks, show you the words, and tell you when to hang up.
          </p>
          <div className="row">
            <a href="#call" className="button solid">
              Hear a call get stopped
            </a>
            <Link href="/try" className="button">
              Talk to an agent
            </Link>
          </div>
          <p className="small soft">Free, no account. It runs in your browser.</p>
        </div>
        <Hero />
      </section>

      <section id="call" className={`wrap ${css.part}`}>
        <h2>The electricity office, in a hurry</h2>
        <p className={css.lead}>
          A caller says the power goes off tonight. The Interrupter is listening. The words it picks up are marked, and the door shows what it thinks.
        </p>
        <CallShown />
      </section>

      <section id="agents" className={`wrap ${css.part}`}>
        <h2>A call is someone at your door</h2>
        <p className={css.lead}>
          You wouldn&rsquo;t open the door to every knock, so you have a peephole, a chain and a bell. Each agent does one of those jobs. Say a line to each and see what it does.
        </p>
        <ul className={css.six}>
          {ORDER.map((id) => (
            <Meet key={id} id={id} />
          ))}
        </ul>
      </section>

      <section id="film" className={css.night}>
        <div className="wrap">
          <h2>One minute at the door</h2>
          <Film />
        </div>
      </section>

      <section className={`wrap ${css.part} ${css.beside}`}>
        <h2>Why it won&rsquo;t tell you if a voice is fake</h2>
        <div className="stack">
          <p>
            Because it would often be wrong. Researchers tested 22 detectors on more realistic recordings, and they <From id="2508.10949">lost 43% of their performance</From>. Real mobile calls <From id="2610.27459">change the sound again</From>.
          </p>
          <p>
            People do no better. In a small test, listeners were right <From id="2602.20061">37.5% of the time</From>. A coin would have beaten them.
          </p>
          <p>
            And it is the wrong question. A real person can read you a scam script, and a machine can honestly confirm your dentist appointment. What matters is what the caller wants and whether they let you check. So that is what the agents watch.
          </p>
        </div>
      </section>

      <section className={`wrap ${css.part}`}>
        <h2>They miss some. Here is which ones.</h2>
        <p className={css.lead}>
          We kept 24 calls back until the rules were fixed. The Listener warned before the dangerous request on {listener!.warnedBefore} of {listener!.scams} scams. We were aiming for 12.
        </p>
        <Marks short />
        <p>
          <Link href="/lineup">See every agent, the public test sets, and how we score</Link>
        </p>
      </section>

      <section className={`wrap ${css.part} ${css.beside}`}>
        <div className="stack">
          <h2>What happens to a sentence</h2>
          <p>Five parts, in this order. Open one to see what it does. All of them run on your device.</p>
          <p>
            <Link href="/how">How it is built, and why</Link>
          </p>
        </div>
        <Path />
      </section>

      <section className={`wrap ${css.part} ${css.beside}`}>
        <h2>What it can&rsquo;t do</h2>
        <ul className={css.cannot}>
          <li>Hear a phone call directly. You need the speaker on and a second device, or your own typing.</li>
          <li>Promise that a caller is honest. &ldquo;Nothing odd yet&rdquo; is the best it will ever say.</li>
          <li>Understand every accent. Strong accents and bad speakerphones are untested.</li>
          <li>Rest on a big trial. We wrote most of the test calls ourselves, and written calls are easier than real ones.</li>
          <li>Get money back. If you have paid someone, call your bank first, then report it.</li>
        </ul>
      </section>

      <section className={`wrap ${css.part} ${css.beside}`}>
        <h2>Questions</h2>
        <div className={css.asked}>
          {ASKED.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={`wrap ${css.part} ${css.close}`}>
        <h2>Next time, let them answer first.</h2>
        <div className="row">
          <Link href="/try" className="button solid">
            Talk to an agent
          </Link>
          <Link href="/card" className="button">
            Print the fridge card
          </Link>
          <a href={SITE.repo} className="button">
            Read the code
          </a>
        </div>
      </section>
    </>
  );
}
