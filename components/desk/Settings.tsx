"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { live } from "@/adapters/live";
import { mind } from "@/adapters/mind";
import { PARTS, type Part } from "@/adapters/models";
import { kept, type Kept } from "@/adapters/store";
import { BrowserVoice, englishVoices } from "@/adapters/voice";
import { hideWord, tidy } from "@/adapters/word";
import { OUTCOME, REGION } from "@/content/site";
import { AGENTS } from "@/core/agents";
import { replay } from "@/core/ledger";
import type { Region } from "@/core/types";
import { PartRow } from "./Desk";
import css from "./desk.module.css";

const SIZES: Record<Kept["size"], string> = { normal: "Normal", large: "Large", larger: "Larger" };

function Word() {
  const { word } = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  return (
    <section id="word" className="stack">
      <h2>Family word</h2>
      <p>
        Pick something a stranger couldn&rsquo;t find online, and agree on it face to face. A pet&rsquo;s name or a birthday is too easy. We keep a scrambled copy that can check a guess but can&rsquo;t be
        read back, so write the word down somewhere safe.
      </p>
      <form
        className={css.typed}
        onSubmit={async (e) => {
          e.preventDefault();
          kept.set({ word: await hideWord(text) });
          setText("");
          setNote(kept.saves ? "Family word saved." : "This browser is not letting us save anything.");
        }}
      >
        <label htmlFor="family" className="unseen">
          Family word
        </label>
        <input id="family" className="field" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder={word ? "Type a new word to replace the old one" : "Two or three words work well"} />
        <button className="button" disabled={tidy(text).length < 4}>
          Save word
        </button>
      </form>
      <p role="status" className="small">
        {note || (word ? "A word is saved." : "No word is saved.")}{" "}
        {word && (
          <button
            type="button"
            className={css.link}
            onClick={() => {
              kept.set({ word: null });
              setNote("Family word removed.");
            }}
          >
            Remove it
          </button>
        )}
      </p>
    </section>
  );
}

function Contacts() {
  const { contacts } = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const digits = number.replace(/[^\d+]/g, "");
  return (
    <section id="people" className="stack">
      <h2>People to call back</h2>
      <p>Numbers you already trust. The Verifier offers these after a call, and &ldquo;Tell someone&rdquo; writes to the first.</p>
      {contacts.length > 0 && (
        <ul className={css.list}>
          {contacts.map((c) => (
            <li key={c.number}>
              <span>
                <b>{c.name}</b> {c.number}
              </span>
              <button type="button" className={css.link} onClick={() => kept.set({ contacts: contacts.filter((o) => o !== c) })}>
                Remove<span className="unseen"> {c.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className={css.typed}
        onSubmit={(e) => {
          e.preventDefault();
          kept.set({ contacts: [...contacts.filter((c) => c.number !== digits), { name: name.trim(), number: digits }] });
          setName("");
          setNumber("");
        }}
      >
        <label className={css.small}>
          <span className="small">Name</span>
          <input className="field" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={css.small}>
          <span className="small">Number</span>
          <input className="field" type="tel" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} />
        </label>
        <button className="button" disabled={!name.trim() || digits.length < 5}>
          Add
        </button>
      </form>
    </section>
  );
}

export function Settings() {
  const now = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [sure, setSure] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    void englishVoices().then(setVoices);
  }, []);

  return (
    <div className={css.settings}>
      <section className="stack">
        <h2>Reading and sound</h2>
        <div className={css.typed}>
          <label className={css.small}>
            <span className="small">Text size</span>
            <select className="field" value={now.size} onChange={(e) => kept.set({ size: e.target.value as Kept["size"] })}>
              {Object.entries(SIZES).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className={css.small}>
            <span className="small">Advice for</span>
            <select className="field" value={now.region} onChange={(e) => kept.set({ region: e.target.value as Region })}>
              {Object.entries(REGION).map(([id, { name }]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label className={css.small}>
            <span className="small">Agent&rsquo;s voice</span>
            <select className="field" value={now.voice ?? ""} onChange={(e) => kept.set({ voice: e.target.value || null })}>
              <option value="">Our recordings, then your browser&rsquo;s voice</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="button" onClick={() => void new BrowserVoice(now.region).speak("Before we go on, who's asking?", "agent")}>
            Hear it
          </button>
        </div>
        <label className={css.check}>
          <input type="checkbox" checked={now.still} onChange={(e) => kept.set({ still: e.target.checked })} />
          Keep everything still
        </label>
        <p className="small soft">Captions are always on.</p>
      </section>

      <Word />
      <Contacts />

      <section className="stack">
        <h2>Models on this device</h2>
        <ul>
          {(Object.keys(PARTS) as Part[]).map((p) => (
            <PartRow key={p} part={p} />
          ))}
        </ul>
      </section>

      <section className="stack">
        <h2>Saved calls</h2>
        {now.calls.length === 0 ? (
          <p className="soft">None. After a call you can choose to save its transcript here.</p>
        ) : (
          <ul className={css.list}>
            {now.calls.map((c) => {
              const call = replay(c.log);
              return (
                <li key={c.id}>
                  <details>
                    <summary>
                      {new Date(c.savedAt).toLocaleString()}, {AGENTS[call.agent].name}: {OUTCOME[call.outcome].word.toLowerCase()}
                    </summary>
                    <ol>
                      {call.turns.map((t) => (
                        <li key={t.id}>
                          <b>{t.who === "caller" ? "Caller" : t.who === "user" ? "You" : AGENTS[call.agent].name}:</b> {t.text}
                        </li>
                      ))}
                    </ol>
                  </details>
                  <button type="button" className={css.link} onClick={() => kept.set({ calls: now.calls.filter((o) => o.id !== c.id) })}>
                    Delete<span className="unseen"> this call</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="stack">
        <h2>Delete everything</h2>
        <p>Removes your settings, family word, contacts, saved calls and downloaded models from this browser. There is no other copy to restore from.</p>
        {sure ? (
          <div className="row">
            <button
              type="button"
              className="button solid"
              onClick={async () => {
                mind.forget();
                live.drop();
                await kept.wipe();
                setSure(false);
                setGone(true);
              }}
            >
              Yes, delete everything
            </button>
            <button type="button" className="button" onClick={() => setSure(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button type="button" className="button" onClick={() => setSure(true)}>
            Delete everything
          </button>
        )}
        <p role="status">{gone && "Everything was deleted."}</p>
      </section>
    </div>
  );
}
