import type { Metadata } from "next";
import Link from "next/link";
import css from "@/components/site/site.module.css";
import { SITE } from "@/content/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What stays on your device, what leaves it and when, and what to know about consent before you listen to a call.",
};

export default function Privacy() {
  return (
    <div className="wrap">
      <header className={css.top}>
        <h1>What goes where</h1>
        <p className={css.lead}>Your calls stay on your device. There is one exception, and you have to switch it on yourself.</p>
      </header>
      <div className={css.prose}>
        <h2>On your device</h2>
        <ul>
          <li>Sound is turned into text in your browser and then dropped. We never store it.</li>
          <li>The transcript is gone when you close the page, unless you press save. Saved calls stay in this browser.</li>
          <li>Your family word is stored scrambled, so it can be checked but not read back.</li>
          <li>
            Phone numbers you add stay in this browser. You can delete everything at once in <Link href="/settings">settings</Link>.
          </li>
        </ul>

        <h2>What the site fetches</h2>
        <p>
          The page itself comes from Vercel, which hosts it and, like any host, sees your IP address. If you use the microphone or an audio file, your browser
          downloads the speech models from Hugging Face, which sees your address too. Neither gets your words or your sound.
        </p>
        <p>There are no accounts, no analytics and no cookies.</p>

        <h2 id="key">If you add your own key</h2>
        <ul>
          <li>The words of the call go to Vercel AI Gateway and to the company that runs the model. Their rules then apply.</li>
          <li>Lines to be spoken pass through this site&rsquo;s server on the way, because the voice service can&rsquo;t be called from a browser. We don&rsquo;t log them or the key.</li>
          <li>The key is held in this tab&rsquo;s memory. Closing or reloading the tab forgets it.</li>
        </ul>

        <h2 id="consent">Before you listen to a call</h2>
        <p>
          Laws on listening to and recording calls differ. In much of the US it is enough that one person on the call agrees, and that can be you. California
          and several other states want everyone to agree. Whether live transcription counts as recording is still being argued in court.
        </p>
        <p>
          We keep no sound, which may not settle the question where you live. If you&rsquo;re unsure, tell the caller you have an assistant listening. An honest
          caller seldom minds. This is general information, not legal advice.
        </p>

        <h2>Check for yourself</h2>
        <p>
          The code is <a href={SITE.repo}>public</a>. You can also open your browser&rsquo;s network panel during a call and watch: one of our tests does exactly
          that.
        </p>
      </div>
      <nav className={css.next} aria-label="Read next">
        <Link href="/how">How it works</Link>
        <Link href="/settings">Settings</Link>
      </nav>
    </div>
  );
}
