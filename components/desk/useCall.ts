"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { live } from "@/adapters/live";
import { mind } from "@/adapters/mind";
import { EMPTY, Session, type Voice } from "@/adapters/session";
import { framesOf, openMic, readFile, ring } from "@/adapters/sound";
import { kept } from "@/adapters/store";
import { BrowserVoice, SILENT } from "@/adapters/voice";
import { checkWord } from "@/adapters/word";
import type { Sample } from "@/content/samples";
import type { AgentId, Region } from "@/core/types";

export type Way = "mic" | "sample" | "file" | "text";

interface Run {
  session: Session;
  way: Way;
  /** Lets go of the microphone or stops the player. */
  release: () => void | Promise<void>;
}

const quiet = () => () => {};
const none = () => EMPTY;
const spoken = (region: Region) => new BrowserVoice(region, live.on ? live.voice : undefined);

const WHY_NO_MIC: Record<string, string> = {
  NotAllowedError: "The microphone is blocked for this site. Allow it in your browser's address bar, or type what they say instead.",
  NotFoundError: "No microphone was found. Plug one in, or type what they say instead.",
  NotReadableError: "Another app is using the microphone. Close it and try again, or type what they say instead.",
};

/** "Me: ..." and "You: ..." are the user's lines. Anything else was said by the caller. */
export function linesOf(text: string): { who: "caller" | "user"; text: string }[] {
  return text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const mine = /^(?:me|you|user|i)\s*:\s*/i.exec(l);
      const theirs = /^(?:caller|them|they|he|she|agent)\s*:\s*/i.exec(l);
      return { who: mine ? "user" : "caller", text: l.slice((mine ?? theirs)?.[0].length ?? 0) };
    });
}

export function useCall() {
  const [run, setRun] = useState<Run | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [speech, setSpeech] = useState(false);
  const [mine, setMineState] = useState(false);
  const [paused, setPausedState] = useState(false);
  const mineNow = useRef(false);
  const hold = useRef<{ wait: Promise<void>; go: () => void } | null>(null);
  const view = useSyncExternalStore(run?.session.subscribe ?? quiet, run?.session.get ?? none, none);

  useEffect(
    () => () => {
      run?.session.end();
      void run?.release();
    },
    [run],
  );

  const setMine = useCallback((on: boolean) => {
    mineNow.current = on;
    setMineState(on);
  }, []);

  const setPaused = useCallback((on: boolean) => {
    if (on) {
      const { promise, resolve } = Promise.withResolvers<void>();
      hold.current ??= { wait: promise, go: resolve };
    } else {
      hold.current?.go();
      hold.current = null;
    }
    setPausedState(on);
  }, []);

  const open = useCallback(
    (agent: AgentId, region: Region, way: Way, voice: Voice, release: Run["release"] = () => {}) => {
      const { word } = kept.get();
      const session = new Session({
        agent,
        region,
        voice,
        think: live.on ? async (turns) => (await Promise.all([mind.hints(turns), live.think(turns)])).flat() : mind.hints,
        improvise: live.on ? live.improvise : undefined,
        checkWord: word ? (text) => checkWord(text, word) : undefined,
        warned: (w) => {
          if (way === "text") return;
          ring();
          navigator.vibrate?.(w.outcome === "hang-up" ? [200, 100, 200, 100, 400] : 200);
        },
      });
      setTrouble(null);
      setMine(false);
      setPaused(false);
      setRun({ session, way, release });
      void session.start();
      return session;
    },
    [setMine, setPaused],
  );

  const playSample = useCallback(
    async (agent: AgentId, sample: Sample) => {
      const session = open(agent, sample.region, "sample", spoken(sample.region));
      for (const line of sample.lines) {
        await session.settled();
        await hold.current?.wait;
        if (session.over) return;
        await session.take({ ...line, aloud: true });
      }
      await session.settled();
      session.end();
    },
    [open],
  );

  const readText = useCallback(
    async (agent: AgentId, region: Region, text: string) => {
      const session = open(agent, region, "text", SILENT);
      for (const line of linesOf(text)) void session.take(line);
      await session.settled();
      session.end();
    },
    [open],
  );

  const readAudio = useCallback(
    async (agent: AgentId, region: Region, file: Blob) => {
      setBusy(true);
      setTrouble(null);
      try {
        await mind.load("ear");
        const audio = await readFile(file);
        const session = open(agent, region, "file", SILENT);
        const stop = mind.listen({ heard: (text) => void session.take({ who: "caller", text }), trouble: setTrouble });
        for (const frame of framesOf(audio)) mind.frame(frame);
        await mind.flush();
        stop();
        await session.settled();
        session.end();
        if (!session.get().call.turns.length) setTrouble("No speech was found in that file.");
      } catch {
        setTrouble("That file couldn't be read. Try an MP3, WAV or M4A.");
      } finally {
        setBusy(false);
      }
    },
    [open],
  );

  const listen = useCallback(
    async (agent: AgentId, region: Region) => {
      setBusy(true);
      setTrouble(null);
      try {
        await mind.load("ear");
        let session: Session | null = null;
        const close = await openMic((frame) => {
          // The agent's own voice comes back through the microphone, so those moments are skipped.
          if (session && !session.over && !session.talking) mind.frame(frame);
        });
        let stop = () => {};
        const started = open(agent, region, "mic", spoken(region), async () => {
          close();
          setSpeech(false);
          stop();
        });
        session = started;
        stop = mind.listen({
          heard: (text) => void started.take({ who: agent === "sparring" || mineNow.current ? "user" : "caller", text }),
          speaking: setSpeech,
          trouble: setTrouble,
        });
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        setTrouble(WHY_NO_MIC[name] ?? "The speech reader couldn't start. Check your connection and try again, or type what they say instead.");
      } finally {
        setBusy(false);
      }
    },
    [open],
  );

  /** A call with no sound at all: every line is typed. */
  const type = useCallback((agent: AgentId, region: Region) => void open(agent, region, "text", spoken(region)), [open]);

  const say = useCallback((text: string, who: "caller" | "user") => run?.session.take({ who, text }), [run]);

  const end = useCallback(async () => {
    if (!run) return;
    if (run.way === "mic") await mind.flush();
    setPaused(false);
    run.session.end();
    await run.release();
  }, [run, setPaused]);

  const clear = useCallback(() => {
    setRun(null);
    setTrouble(null);
  }, []);

  return { view, way: run?.way ?? null, on: run !== null, busy, trouble, speech, mine, setMine, paused, setPaused, playSample, readText, readAudio, listen, type, say, end, clear };
}
