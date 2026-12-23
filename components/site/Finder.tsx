"use client";

import { useDeferredValue, useState } from "react";
import type { Source } from "./Source";
import css from "./site.module.css";

const TOPIC: Record<string, string> = {
  warn: "Warning people",
  detect: "Spotting scam calls",
  voice: "Fake voices",
  attack: "How attacks work",
  people: "Who gets caught, and practice",
  bait: "Wasting scammers' time",
  privacy: "Privacy",
  money: "Money lost",
  market: "Other products",
};

export function Finder({ sources }: { sources: Source[] }) {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const words = useDeferredValue(text).toLowerCase().split(/\s+/).filter(Boolean);
  const found = sources.filter(
    (s) => (!topic || s.topic === topic) && words.every((w) => `${s.title} ${s.by} ${s.note} ${s.date}`.toLowerCase().includes(w)),
  );
  return (
    <div className={css.finder}>
      <label>
        Search titles, authors and notes
        <input className="field" type="search" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className={css.chips} role="group" aria-label="Topic">
        {Object.entries(TOPIC).map(([id, name]) => (
          <button key={id} type="button" className="button" aria-pressed={topic === id} onClick={() => setTopic(topic === id ? null : id)}>
            {name}
          </button>
        ))}
      </div>
      <p role="status">
        {found.length === sources.length ? `${sources.length} sources` : `${found.length} of ${sources.length} sources`}
        {!found.length && ". Try fewer words or another topic."}
      </p>
      <ul className={css.found}>
        {found.map((s) => (
          <li key={s.id}>
            <a href={s.href}>{s.title}</a>
            <p className="small soft">
              {s.by}
              {s.date ? `, ${s.date.slice(0, 4)}` : ""}
            </p>
            <p>{s.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
