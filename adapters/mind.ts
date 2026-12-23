import type { Hint } from "../core/meaning.ts";
import type { Turn } from "../core/types.ts";
import { PARTS, type Part } from "./models.ts";
import { kept } from "./store.ts";

type Line = Pick<Turn, "who" | "text">;

export type ToWorker =
  | { type: "load"; part: Part }
  | { type: "think"; id: number; turns: Line[] }
  | { type: "frame"; audio: Float32Array }
  | { type: "flush" }
  | { type: "rewind" };

export type FromWorker =
  | { type: "progress"; part: Part; loaded: number }
  | { type: "ready"; part: Part }
  | { type: "failed"; part: Part; why: string }
  | { type: "thought"; id: number; hints: Hint[] }
  | { type: "heard"; text: string }
  | { type: "speaking"; on: boolean }
  | { type: "at"; seconds: number }
  | { type: "flushed" }
  | { type: "trouble"; why: string };

export type PartState = { is: "off" } | { is: "loading"; share: number } | { is: "ready" } | { is: "failed"; why: string };
export type Parts = Record<Part, PartState>;

export interface Hearing {
  heard(text: string): void;
  speaking?(on: boolean): void;
  at?(seconds: number): void;
  trouble?(why: string): void;
}

/** A warning that comes late is worth less than one from the rules alone. */
const PATIENCE = 2500;

const OFF: Parts = { ear: { is: "off" }, sense: { is: "off" }, second: { is: "off" } };

class Mind {
  #worker: Worker | null = null;
  #parts: Parts = OFF;
  #watching = new Set<() => void>();
  #waiting = new Map<Part, { done: Promise<void>; yes: () => void; no: (e: Error) => void }>();
  #thoughts = new Map<number, (h: Hint[]) => void>();
  #flushed: (() => void) | null = null;
  #hearing: Hearing | null = null;
  #next = 0;

  readonly parts = () => this.#parts;
  readonly none = () => OFF;
  readonly subscribe = (f: () => void) => {
    this.#watching.add(f);
    return () => void this.#watching.delete(f);
  };

  #set(part: Part, state: PartState) {
    this.#parts = { ...this.#parts, [part]: state };
    for (const f of this.#watching) f();
  }

  #send(message: ToWorker) {
    if (!this.#worker) {
      this.#worker = new Worker(new URL("./mind.worker.ts", import.meta.url), { type: "module" });
      this.#worker.onmessage = (e: MessageEvent<FromWorker>) => this.#hear(e.data);
      this.#worker.onerror = () => this.#crash();
    }
    this.#worker.postMessage(message);
  }

  /** The rules keep working without the worker, so a crash only takes the extras away. */
  #crash() {
    this.#worker?.terminate();
    this.#worker = null;
    for (const done of this.#thoughts.values()) done([]);
    this.#thoughts.clear();
    this.#flushed?.();
    this.#hearing?.trouble?.("The speech reader stopped.");
    for (const part of Object.keys(PARTS) as Part[]) {
      if (this.#parts[part].is === "off") continue;
      this.#set(part, { is: "failed", why: "It stopped unexpectedly." });
      this.#waiting.get(part)?.no(new Error("stopped"));
      this.#waiting.delete(part);
    }
  }

  #hear(m: FromWorker) {
    if (m.type === "progress") this.#set(m.part, { is: "loading", share: Math.min(0.99, m.loaded / PARTS[m.part].bytes) });
    else if (m.type === "ready") {
      this.#set(m.part, { is: "ready" });
      const had = kept.get().parts;
      if (!had.includes(m.part)) kept.set({ parts: [...had, m.part] });
      this.#waiting.get(m.part)?.yes();
      this.#waiting.delete(m.part);
    } else if (m.type === "failed") {
      this.#set(m.part, { is: "failed", why: m.why });
      this.#waiting.get(m.part)?.no(new Error(m.why));
      this.#waiting.delete(m.part);
    } else if (m.type === "thought") {
      this.#thoughts.get(m.id)?.(m.hints);
      this.#thoughts.delete(m.id);
    } else if (m.type === "flushed") this.#flushed?.();
    else if (m.type === "heard") this.#hearing?.heard(m.text);
    else if (m.type === "speaking") this.#hearing?.speaking?.(m.on);
    else if (m.type === "at") this.#hearing?.at?.(m.seconds);
    else this.#hearing?.trouble?.(m.why);
  }

  load(part: Part): Promise<void> {
    if (this.#parts[part].is === "ready") return Promise.resolve();
    const already = this.#waiting.get(part);
    if (already) return already.done;
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    this.#waiting.set(part, { done: promise, yes: resolve, no: reject });
    this.#set(part, { is: "loading", share: 0 });
    this.#send({ type: "load", part });
    return promise;
  }

  /** What the models make of the newest line. Empty when none are loaded or they take too long. */
  hints = (turns: readonly Line[]): Promise<Hint[]> => {
    if (this.#parts.sense.is !== "ready" && this.#parts.second.is !== "ready") return Promise.resolve([]);
    const id = ++this.#next;
    return new Promise((done) => {
      const late = setTimeout(() => {
        this.#thoughts.delete(id);
        done([]);
      }, PATIENCE);
      this.#thoughts.set(id, (h) => {
        clearTimeout(late);
        done(h);
      });
      this.#send({ type: "think", id, turns: turns.slice(-3).map(({ who, text }) => ({ who, text })) });
    });
  };

  /** Starts a fresh stretch of listening. Call the result to stop. */
  listen(hearing: Hearing): () => void {
    this.#hearing = hearing;
    this.#send({ type: "rewind" });
    return () => {
      if (this.#hearing === hearing) this.#hearing = null;
    };
  }

  frame(audio: Float32Array) {
    this.#send({ type: "frame", audio });
  }

  flush(): Promise<void> {
    return new Promise((done) => {
      this.#flushed = () => {
        this.#flushed = null;
        done();
      };
      this.#send({ type: "flush" });
    });
  }

  /** Lets go of the models after the user deletes everything. */
  forget() {
    this.#worker?.terminate();
    this.#worker = null;
    this.#parts = OFF;
    for (const f of this.#watching) f();
  }
}

export const mind = new Mind();
