"use client";

import { useState, useSyncExternalStore } from "react";
import { kept } from "@/adapters/store";
import { Door } from "@/components/Door";
import { OUTCOME, REGION } from "@/content/site";
import { outcomeOf } from "@/core/ledger";
import type { TacticId } from "@/core/types";
import css from "./now.module.css";

const HEARD: { id: TacticId; say: string }[] = [
  { id: "secret-code", say: "A code, PIN or password" },
  { id: "money", say: "Money, gift cards or a payment" },
  { id: "remote-access", say: "To install an app or share my screen" },
  { id: "personal-details", say: "My ID, card or account number" },
  { id: "secrecy", say: "To keep it secret" },
  { id: "stay-on-line", say: "To stay on the line" },
  { id: "threat", say: "They threaten arrest or a cut-off" },
  { id: "distress", say: "Family is in trouble" },
];

/** Uses the same rule as the agents, with taps in place of a transcript. */
export function Now() {
  const { region, contacts } = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [picked, setPicked] = useState<TacticId[]>([]);
  const outcome = outcomeOf(picked.map((tactic) => ({ tactic, turnId: 0, quote: "", source: "rules" })));
  const toggle = (id: TacticId) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className={`wrap ${css.page}`}>
      <h1 className={css.title}>What do they want?</h1>
      <p>Tap everything that fits. You can hang up at any time, and that is never rude.</p>
      <div className={css.choices} role="group" aria-label="What the caller wants">
        {HEARD.map(({ id, say }) => (
          <button key={id} type="button" aria-pressed={picked.includes(id)} onClick={() => toggle(id)}>
            {say}
          </button>
        ))}
      </div>

      <section className={css.answer} data-outcome={outcome} role="status" aria-live="assertive">
        <Door outcome={outcome} size="0.5rem" />
        <div>
          <h2>{OUTCOME[outcome].word}</h2>
          {outcome === "nothing-odd" ? (
            <p>If anything feels wrong, you don&rsquo;t need a reason to end the call.</p>
          ) : (
            <p>
              Say this: <strong>&ldquo;{outcome === "hang-up" ? "I'm hanging up now. I'll call back on a number I find myself." : "I don't do this by phone. What's your name? I'll call back."}&rdquo;</strong>
            </p>
          )}
        </div>
      </section>

      {outcome !== "nothing-odd" && (
        <section className={css.after}>
          <h2>If you already paid or told them something</h2>
          <ol>
            <li>Call your bank on the number printed on your card.</li>
            <li>Change the password if you read out a code.</li>
            {REGION[region].report.map((r) => (
              <li key={r.href}>
                <a href={r.href}>{r.name}</a>
              </li>
            ))}
          </ol>
          {contacts.length > 0 && (
            <p className="row">
              {contacts.slice(0, 3).map((c) => (
                <a key={c.number} className="button" href={`tel:${c.number}`}>
                  Call {c.name}
                </a>
              ))}
            </p>
          )}
        </section>
      )}
      <p className={css.where}>
        Showing numbers for {REGION[region].name}.{" "}
        <button type="button" onClick={() => kept.set({ region: region === "IN" ? "US" : "IN" })}>
          Switch to {REGION[region === "IN" ? "US" : "IN"].name}
        </button>
      </p>
    </div>
  );
}
