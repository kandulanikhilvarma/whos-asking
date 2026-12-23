"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { live } from "@/adapters/live";
import { mind } from "@/adapters/mind";
import { megabytes, PARTS, type Part } from "@/adapters/models";
import { kept } from "@/adapters/store";
import { Ledger, OutcomeBar, Transcript } from "@/components/Transcript";
import { samplesFor } from "@/content/samples";
import { REGION, ROLE } from "@/content/site";
import { AGENTS } from "@/core/agents";
import type { AgentId, Region } from "@/core/types";
import { LiveKey } from "./LiveKey";
import { Record } from "./Record";
import { useCall } from "./useCall";
import css from "./desk.module.css";

const IDS = Object.keys(AGENTS) as AgentId[];

/** One downloadable model: what it does, how big it is, and where it has got to. */
export function PartRow({ part }: { part: Part }) {
  const state = useSyncExternalStore(mind.subscribe, mind.parts, mind.none)[part];
  const { name, does, bytes } = PARTS[part];
  const load = () => void mind.load(part).catch(() => {});
  return (
    <li className={css.part}>
      <div>
        <h3>{name}</h3>
        <p className="small soft">{does}</p>
        {state.is === "failed" && (
          <p className="small" role="alert">
            That didn&rsquo;t download. Check your connection and try again.
          </p>
        )}
      </div>
      {state.is === "ready" ? (
        <p className={css.ready}>Ready</p>
      ) : state.is === "loading" ? (
        <label className={css.progress}>
          <span className="small">
            {Math.round(state.share * 100)}% of {megabytes(bytes)}
          </span>
          <progress value={state.share} max={1} />
        </label>
      ) : (
        <button type="button" className="button" onClick={load}>
          Download {megabytes(bytes)}
        </button>
      )}
    </li>
  );
}

function Setup({ call, agent, setAgent }: { call: ReturnType<typeof useCall>; agent: AgentId; setAgent: (a: AgentId) => void }) {
  const { region, word } = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const ear = useSyncExternalStore(mind.subscribe, mind.parts, mind.none).ear;
  const [text, setText] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const a = AGENTS[agent];
  const loading = call.busy && ear.is === "loading";

  return (
    <div className={css.setup}>
      <fieldset className={css.agents}>
        <legend className={css.legend}>Who should answer?</legend>
        {IDS.map((id) => (
          <label key={id} className={css.agent}>
            <input type="radio" name="agent" value={id} checked={agent === id} onChange={() => setAgent(id)} />
            <span>
              <b>{AGENTS[id].name}</b>
              <span className="small">{AGENTS[id].line}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className={css.ways}>
        <div>
          <h2>{a.name}</h2>
          <p>{ROLE[agent]}</p>
          <p className="soft">It won&rsquo;t {a.wont.charAt(0).toLowerCase() + a.wont.slice(1)}</p>
        </div>

        <section aria-labelledby="hear">
          <h3 id="hear">Play a sample call</h3>
          <p className="small soft">Written by us and read by a synthetic voice. Nothing to download.</p>
          <div className="row">
            {samplesFor(agent).map((s) => (
              <button key={s.id} type="button" className="button" onClick={() => void call.playSample(agent, s)}>
                {s.title}
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="mic">
          <h3 id="mic">Use your microphone</h3>
          <p className="small soft">
            {ear.is === "ready"
              ? "The speech reader is ready. Sound is turned into text on this device and then dropped."
              : `Needs the speech reader, a ${megabytes(PARTS.ear.bytes)} download that stays on this device. Your voice never leaves it.`}
          </p>
          {agent === "verifier" && !word && (
            <p className="small">
              No family word is saved yet, so any caller will be turned away. <Link href="/settings#word">Set one first</Link>
            </p>
          )}
          <div className="row">
            <button type="button" className="button solid" disabled={call.busy} onClick={() => void call.listen(agent, region)}>
              {loading ? `Getting the speech reader, ${Math.round(ear.share * 100)}%` : ear.is === "ready" ? "Start listening" : `Download ${megabytes(PARTS.ear.bytes)} and start`}
            </button>
            <button type="button" className="button" onClick={() => call.type(agent, region)}>
              Type instead
            </button>
          </div>
          <p className="small soft">
            Some places want everyone on a call to agree before it is transcribed. <Link href="/privacy#consent">Where that matters</Link>
          </p>
        </section>

        {a.hears === "caller" && (
          <section aria-labelledby="paste">
            <h3 id="paste">Check a call that already happened</h3>
            <label className="small soft" htmlFor="said">
              Paste or type what they said, one line each. Start your own lines with &ldquo;Me:&rdquo;.
            </label>
            <textarea
              id="said"
              className="field"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={"This is the fraud department at your bank.\nMe: What happened?\nRead me the code we just sent you."}
            />
            <div className="row">
              <button type="button" className="button" disabled={!text.trim()} onClick={() => void call.readText(agent, region, text)}>
                Check this text
              </button>
              <button type="button" className="button" disabled={call.busy} onClick={() => file.current?.click()}>
                Choose an audio file
              </button>
              <input
                ref={file}
                type="file"
                accept="audio/*"
                hidden
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  e.target.value = "";
                  if (chosen) void call.readAudio(agent, region, chosen);
                }}
              />
            </div>
          </section>
        )}

        {call.trouble && (
          <p role="alert" className={css.trouble}>
            {call.trouble}
          </p>
        )}

        <details className={css.more}>
          <summary>Better ears, bigger downloads</summary>
          <p className="small soft">
            Without these, a list of phrases does the work. Each one stays on this device after the first download, along with about 5 MB of code to run it.
          </p>
          <ul>
            {(Object.keys(PARTS) as Part[]).map((p) => (
              <PartRow key={p} part={p} />
            ))}
          </ul>
        </details>
        <LiveKey />
      </div>
    </div>
  );
}

function OnCall({ call }: { call: ReturnType<typeof useCall> }) {
  const keyTrouble = useSyncExternalStore(live.subscribe, live.get, live.fresh).trouble;
  const [text, setText] = useState("");
  const { view, way } = call;
  const agent = AGENTS[view.call.agent];
  const over = view.call.ended;
  const top = useRef<HTMLHeadingElement>(null);
  const writes = way === "mic" || way === "text";

  useEffect(() => top.current?.focus(), []);

  return (
    <div className={css.call}>
      <h2 ref={top} tabIndex={-1} className="unseen">
        On a call with the {agent.name}
      </h2>
      <OutcomeBar call={view.call} />

      {over && <Record view={view} again={call.clear} />}

      <div className={css.columns}>
        <section aria-label="Transcript" className="stack">
          <Transcript
            view={view}
            empty={way === "mic" ? "Listening. Words appear here as they are heard." : way === "file" ? "Reading the file. This takes a moment." : "Nothing has been said yet."}
          />
          {!over && (
            <div className={`stack ${css.controls}`}>
              {writes && (
                <form
                  className={css.typed}
                  onSubmit={(e) => {
                    e.preventDefault();
                    void call.say(text, agent.hears === "user" || call.mine ? "user" : "caller");
                    setText("");
                  }}
                >
                  <label htmlFor="line" className="unseen">
                    Type a line
                  </label>
                  <input
                    id="line"
                    className="field"
                    autoComplete="off"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={agent.hears === "user" || call.mine ? "Type what you say" : "Type what the caller says"}
                  />
                  <button className="button" disabled={!text.trim()}>
                    Add
                  </button>
                </form>
              )}
              <div className="row">
                <button type="button" className="button solid" onClick={() => void call.end()}>
                  End the call
                </button>
                {way === "sample" && (
                  <button type="button" className="button" onClick={() => call.setPaused(!call.paused)}>
                    {call.paused ? "Carry on" : "Pause after this line"}
                  </button>
                )}
                {writes && agent.hears === "caller" && (
                  <button type="button" className="button" aria-pressed={call.mine} onClick={() => call.setMine(!call.mine)}>
                    {call.mine ? "These are my words" : "I'm the one talking"}
                  </button>
                )}
                {way === "mic" && (
                  <p className="small soft" role="status">
                    {call.speech ? "Hearing speech" : "Listening"}
                  </p>
                )}
              </div>
            </div>
          )}
          {[call.trouble, keyTrouble].map(
            (t) =>
              t && (
                <p key={t} role="alert" className={css.trouble}>
                  {t}
                </p>
              ),
          )}
        </section>
        <section aria-labelledby="noted" className={css.noted}>
          <h2 id="noted">What the caller is doing</h2>
          <Ledger call={view.call} />
        </section>
      </div>
    </div>
  );
}

export function Desk({ first }: { first?: AgentId }) {
  const call = useCall();
  const saved = useSyncExternalStore(kept.subscribe, kept.get, kept.fresh);
  const [picked, setPicked] = useState<AgentId | undefined>(first);
  const agent = picked ?? saved.agent;

  // Models already on this device load from its own storage, so nothing is downloaded here.
  useEffect(() => {
    for (const part of kept.get().parts) void mind.load(part).catch(() => {});
  }, []);

  return call.on ? (
    <OnCall call={call} />
  ) : (
    <>
      <Setup
        call={call}
        agent={agent}
        setAgent={(a) => {
          setPicked(a);
          kept.set({ agent: a });
        }}
      />
      <p className={`small soft ${css.where}`}>
        Advice is set for {REGION[saved.region].name}.{" "}
        <button type="button" className={css.link} onClick={() => kept.set({ region: saved.region === "IN" ? "US" : ("IN" satisfies Region) })}>
          Switch to {REGION[saved.region === "IN" ? "US" : "IN"].name}
        </button>{" "}
        <Link href="/settings">All settings</Link>
      </p>
    </>
  );
}
