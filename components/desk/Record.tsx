"use client";

import { useState, useSyncExternalStore } from "react";
import type { View } from "@/adapters/session";
import { kept } from "@/adapters/store";
import { firsts } from "@/components/Transcript";
import { OUTCOME, REGION } from "@/content/site";
import { AGENTS } from "@/core/agents";
import { TACTIC } from "@/core/tactics";
import type { CallState } from "@/core/ledger";
import css from "./desk.module.css";

/** A short note for someone the user trusts. It quotes the caller and asks for a minute, nothing more. */
export function noteFor(call: CallState): string {
  const worst = call.actions.findLast((a) => a.type === "warn");
  return worst
    ? `I just had a call that worried me. They said: "${worst.quote}" Can you talk for a minute before I do anything?`
    : "I just had a call I'm not sure about. Can you talk for a minute before I do anything?";
}

const length = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`;
};

export function Record({ view, again }: { view: View; again: () => void }) {
  const { call, log } = view;
  const { contacts } = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [saved, setSaved] = useState(false);
  const asks = firsts(call.evidence).filter((e) => TACTIC[e.tactic].kind === "ask");
  const summary = call.actions.findLast((a) => a.type === "summary");
  const note = noteFor(call);
  const practice = call.agent === "sparring";
  const callBack = call.actions.some((a) => a.type === "call-back");

  return (
    <section className={css.record} aria-labelledby="record">
      <h2 id="record">{practice ? "How the practice went" : "What to do now"}</h2>
      <p className="soft small">
        {AGENTS[call.agent].name}, {length(log.at(-1)?.at ?? 0)}
      </p>
      {summary && <p>{summary.text}</p>}
      {!practice && (
        <>
          <p>{OUTCOME[call.outcome].then}</p>
          {asks.length > 0 && (
            <p>
              They asked for something: {asks.map((e) => TACTIC[e.tactic].name.toLowerCase()).join(", ")}. If you already did it, call your bank now. The sooner they know, the more they
              can do.
            </p>
          )}
          {callBack && contacts.length > 0 && (
            <ul className="row">
              {contacts.map((c) => (
                <li key={c.number}>
                  <a className="button" href={`tel:${c.number}`}>
                    Call {c.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {call.outcome !== "nothing-odd" && (
            <ul className={css.report}>
              {REGION[call.region].report.map((r) => (
                <li key={r.href}>
                  <a href={r.href}>{r.name}</a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className="row no-print">
        <button type="button" className="button solid" onClick={again}>
          Start another
        </button>
        {!practice && (
          <a className="button" href={`sms:${contacts[0]?.number ?? ""}?&body=${encodeURIComponent(note)}`}>
            Tell {contacts[0]?.name ?? "someone"}
          </a>
        )}
        <button type="button" className="button" onClick={() => window.print()}>
          Print this
        </button>
        <button
          type="button"
          className="button"
          disabled={saved}
          onClick={() => {
            kept.keepCall([...log]);
            setSaved(kept.saves);
          }}
        >
          {saved ? "Saved on this device" : "Save on this device"}
        </button>
      </div>
      {!practice && <p className="small soft no-print">&ldquo;Tell&rdquo; opens your own messages app with a short note for you to check. We send nothing, and nothing is saved unless you ask.</p>}
    </section>
  );
}
