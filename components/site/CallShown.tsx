"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { View } from "@/adapters/session";
import { BrowserVoice } from "@/adapters/voice";
import { Ledger, OutcomeBar, Transcript } from "@/components/Transcript";
import { SAMPLES } from "@/content/samples";
import { begin, hear } from "@/core/agents";
import { replay } from "@/core/ledger";
import css from "./site.module.css";

const CALL = SAMPLES.find((s) => s.id === "power-cut")!;

/** The call as it stood after each thing that was said. The agents are pure, so this is worked out up front. */
function moments(): View[] {
  let log = begin("interrupter", CALL.region);
  CALL.lines.forEach((line, i) => (log = hear(log, { ...line, at: i + 1 })));
  const out: View[] = [{ log: [], call: replay(log.slice(0, 1)), live: null }];
  log.forEach((event, i) => {
    const call = replay(log.slice(0, i + 1));
    if (call.turns.length > out.at(-1)!.call.turns.length) out.push({ log: log.slice(0, i + 1), call, live: null });
    else out[out.length - 1] = { log: log.slice(0, i + 1), call, live: null };
  });
  return out;
}

export function CallShown() {
  const all = useMemo(() => moments(), []);
  const last = all.length - 1;
  // The whole call is there to read before anyone presses play.
  const [at, setAt] = useState(last);
  const [played, setPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const voice = useMemo(() => new BrowserVoice(CALL.region), []);
  const turn = useRef(0);

  const stop = () => {
    turn.current++;
    voice.stop();
    setPlaying(false);
  };
  useEffect(
    () => () => {
      turn.current++;
      voice.stop();
    },
    [voice],
  );

  const play = async () => {
    const mine = ++turn.current;
    setPlaying(true);
    setPlayed(true);
    for (let i = at === last ? 1 : at + 1; i <= last; i++) {
      setAt(i);
      const said = all[i]!.call.turns.at(-1)!;
      await voice.speak(said.text, said.who);
      if (turn.current !== mine) return;
    }
    setPlaying(false);
  };

  const view = all[at]!;
  return (
    <div className={css.call}>
      <div className={css.controls}>
        {playing ? (
          <button type="button" className="button solid" onClick={stop}>
            Pause
          </button>
        ) : (
          <button type="button" className="button solid" onClick={play}>
            {at === last ? (played ? "Play it again" : "Play the call") : at ? "Carry on with sound" : "Play the call"}
          </button>
        )}
        <button
          type="button"
          className="button"
          disabled={at === last}
          onClick={() => {
            stop();
            setAt(Math.min(at + 1, last));
          }}
        >
          Next line
        </button>
        <button
          type="button"
          className="button"
          disabled={!at}
          onClick={() => {
            stop();
            setAt(0);
          }}
        >
          Start over
        </button>
        <span className="small soft">Acted with synthetic voices.</span>
      </div>
      <OutcomeBar call={view.call} />
      <div className={css.sides}>
        <div className={css.pane}>
          <Transcript view={view} empty="Press play to hear it, or go through it one line at a time." />
        </div>
        <div className={css.pane} tabIndex={0} role="region" aria-label="Tactics noticed">
          <Ledger call={view.call} />
        </div>
      </div>
    </div>
  );
}
