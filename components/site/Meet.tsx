"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ABOUT } from "@/content/agents";
import { OUTCOME } from "@/content/site";
import { AGENTS, begin, hear } from "@/core/agents";
import { replay } from "@/core/ledger";
import type { AgentId } from "@/core/types";
import { Clip, type ClipHandle } from "./Clip";
import css from "./site.module.css";

/** One line in, the agent's real answer out. */
export function answer(id: AgentId) {
  const { region, who, text } = ABOUT[id].try;
  const before = begin(id, region);
  const said = replay(before).turns.length;
  const now = replay(hear(before, { who, text, at: 1 }));
  const reply = now.turns.slice(said + 1).findLast((t) => t.who === "agent")?.text;
  const warned = now.actions.findLast((a) => a.type === "warn");
  return { reply, warned: warned && { word: OUTCOME[warned.outcome].word, reason: warned.reason } };
}

export function Exchange({ id, onAsk }: { id: AgentId; onAsk?: () => void }) {
  const [asked, setAsked] = useState(false);
  const { try: line } = ABOUT[id];
  const { reply, warned } = answer(id);
  return (
    <div className={css.exchange}>
      <p>&ldquo;{line.text}&rdquo;</p>
      {!asked && (
        <button
          type="button"
          className="button"
          onClick={() => {
            setAsked(true);
            onAsk?.();
          }}
        >
          {line.button}
        </button>
      )}
      <div aria-live="polite" className={css.reply}>
        {asked && reply && <p className={css.spoken}>&ldquo;{reply}&rdquo;</p>}
        {asked && !reply && warned && (
          <p>
            <strong>{warned.word}.</strong> {warned.reason}
          </p>
        )}
      </div>
    </div>
  );
}

export function Meet({ id }: { id: AgentId }) {
  const clip = useRef<ClipHandle>(null);
  const agent = AGENTS[id];
  return (
    <li className={css.meet}>
      <Clip ref={clip} shot={ABOUT[id].shot} alt={ABOUT[id].alt} className={css.clip} />
      <div className={css.about}>
        <h3>
          <Link href={`/agents/${id}`}>{agent.name}</Link>
        </h3>
        <p className="soft">{agent.object}</p>
        <p>{agent.line}</p>
        <Exchange id={id} onAsk={() => clip.current?.play()} />
      </div>
    </li>
  );
}
