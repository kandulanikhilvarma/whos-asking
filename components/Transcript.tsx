"use client";

import { useEffect, useRef } from "react";
import type { View } from "@/adapters/session";
import { OUTCOME } from "@/content/site";
import type { CallState } from "@/core/ledger";
import { AGENTS } from "@/core/agents";
import { TACTIC } from "@/core/tactics";
import type { Evidence } from "@/core/types";
import { Door } from "./Door";
import css from "./transcript.module.css";

/** Splits a line around the words that were quoted as evidence. */
export function pieces(text: string, quotes: readonly string[]): { text: string; marked: boolean }[] {
  const marks = new Array<boolean>(text.length).fill(false);
  for (const quote of quotes) {
    const from = text.indexOf(quote);
    if (from >= 0) marks.fill(true, from, from + quote.length);
  }
  const out: { text: string; marked: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out.at(-1);
    if (last?.marked === marks[i]) last!.text += text[i];
    else out.push({ text: text[i]!, marked: marks[i]! });
  }
  return out;
}

export function OutcomeBar({ call, size = "0.42rem" }: { call: CallState; size?: string }) {
  const { word, then } = OUTCOME[call.outcome];
  const why = call.actions.findLast((a) => a.type === "warn");
  return (
    <div className={css.outcome} data-outcome={call.outcome}>
      <Door outcome={call.outcome} size={size} />
      <div role="status" aria-live={call.outcome === "hang-up" ? "assertive" : "polite"}>
        <p className={css.word}>{word}</p>
        <p>{why && call.outcome !== "nothing-odd" ? why.reason : then}</p>
        {why && call.outcome !== "nothing-odd" && <p className={css.next}>{why.next}</p>}
      </div>
    </div>
  );
}

export function Transcript({ view, empty }: { view: View; empty: string }) {
  const { call, live } = view;
  const box = useRef<HTMLDivElement>(null);
  const near = useRef(true);
  const count = call.turns.length + (live ? 1 : 0);

  useEffect(() => {
    if (near.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [count]);

  const name = { caller: "Caller", user: "You", agent: AGENTS[call.agent].name };
  return (
    <div
      ref={box}
      className={css.lines}
      role="log"
      aria-label="What has been said"
      tabIndex={0}
      onScroll={(e) => {
        const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
        near.current = scrollHeight - scrollTop - clientHeight < 60;
      }}
    >
      {!count && <p className={css.empty}>{empty}</p>}
      <ol>
        {call.turns.map((t) => (
          <li key={t.id} data-who={t.who}>
            <b>{name[t.who]}</b>
            <p>
              {pieces(
                t.text,
                call.evidence.filter((e) => e.turnId === t.id && e.tactic !== "hunch").map((e) => e.quote),
              ).map((p, i) => (p.marked ? <mark key={i}>{p.text}</mark> : p.text))}
            </p>
          </li>
        ))}
        {live && (
          <li data-who={live.who} className={css.live}>
            <b>{name[live.who]}</b>
            <p>{live.text}</p>
          </li>
        )}
      </ol>
    </div>
  );
}

/** One entry per tactic, the first time it was heard. */
export const firsts = (evidence: readonly Evidence[]) => evidence.filter((e, i) => evidence.findIndex((other) => other.tactic === e.tactic) === i);

export function Ledger({ call }: { call: CallState }) {
  const found = firsts(call.evidence);
  if (!found.length)
    return <p className={css.empty}>Nothing noted yet. When the caller uses a known tactic, it appears here with the words that gave it away.</p>;
  return (
    <ul className={css.ledger} aria-label="Tactics heard so far">
      {found.map((e) => (
        <li key={e.tactic}>
          <h3>{TACTIC[e.tactic].name}</h3>
          <blockquote>&ldquo;{e.quote}&rdquo;</blockquote>
          <p>{TACTIC[e.tactic].reason}</p>
        </li>
      ))}
    </ul>
  );
}
