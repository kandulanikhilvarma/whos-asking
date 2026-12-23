import { begin, familyWord, hear, reword } from "../core/agents.ts";
import { record, replay, type CallState } from "../core/ledger.ts";
import type { Hint } from "../core/meaning.ts";
import type { Action, AgentId, CallEvent, Region, Turn, Who } from "../core/types.ts";

export interface Voice {
  /** Resolves when the words have been said, or when stop is called. */
  speak(text: string, who: Who): Promise<void>;
  stop(): void;
}

export type Warning = Extract<Action, { type: "warn" }>;

export interface Parts {
  agent: AgentId;
  region: Region;
  voice: Voice;
  /** The models' view of the newest line. The rules run whether or not this is given. */
  think?(turns: readonly Pick<Turn, "who" | "text">[]): Promise<Hint[]>;
  /** A fresh line for the Decoy. Null, a failure or an unfit line leaves the script as it was. */
  improvise?(turns: readonly Pick<Turn, "who" | "text">[]): Promise<string | null>;
  /** true: the family word was said. false: a wrong guess. null: neither. */
  checkWord?(text: string): Promise<boolean | null>;
  warned?(warning: Warning): void;
  clock?(): number;
}

export interface Said {
  who: "caller" | "user";
  text: string;
  /** Play the line before reacting to it, as sample calls do. */
  aloud?: boolean;
  /** Set by sample calls, which carry their own answer to the family word. */
  word?: boolean;
}

export interface View {
  log: readonly CallEvent[];
  call: CallState;
  /** The line being played now, before it joins the transcript. */
  live: Pick<Turn, "who" | "text"> | null;
}

export const EMPTY: View = { log: [], call: replay([]), live: null };

/** Runs one call: takes lines in order, lets the agent answer, and keeps the log. */
export class Session {
  #view: View = EMPTY;
  #watching = new Set<() => void>();
  #line: Promise<void> = Promise.resolve();
  #closed = false;
  #start = 0;
  #clock: () => number;
  /** True while a voice is playing, so the microphone can ignore it. */
  talking = false;

  constructor(private parts: Parts) {
    this.#clock = parts.clock ?? (() => performance.now());
  }

  readonly get = () => this.#view;
  readonly subscribe = (f: () => void) => {
    this.#watching.add(f);
    return () => void this.#watching.delete(f);
  };

  get over() {
    return this.#closed || this.#view.call.ended;
  }

  #show(change: Partial<View>) {
    const next = { ...this.#view, ...change };
    this.#view = change.log ? { ...next, call: replay(next.log) } : next;
    for (const f of this.#watching) f();
  }

  #queue(job: () => Promise<void>): Promise<void> {
    const done = this.#line.then(job);
    this.#line = done.catch(() => {});
    return done;
  }

  start(): Promise<void> {
    this.#start = this.#clock();
    return this.#queue(() => this.#commit(begin(this.parts.agent, this.parts.region)));
  }

  take(said: Said): Promise<void> {
    return this.#queue(() => this.#take(said));
  }

  /** Resolves once everything taken so far has been dealt with. */
  settled(): Promise<void> {
    return this.#line;
  }

  end() {
    if (this.over) return;
    this.#closed = true;
    this.parts.voice.stop();
    this.#show({ live: null, log: [...this.#view.log, { type: "ended", at: this.#now() }] });
  }

  #now = () => Math.round(this.#clock() - this.#start);

  async #speak(text: string, who: Who) {
    this.talking = true;
    try {
      await this.parts.voice.speak(text, who);
    } finally {
      this.talking = false;
    }
  }

  async #take({ who, text, aloud, word }: Said) {
    if (this.over || !text.trim()) return;
    if (aloud) {
      this.#show({ live: { who, text } });
      await this.#speak(text, who);
      if (this.over) return;
    }
    const { log, call } = this.#view;
    const { agent, think, improvise, checkWord } = this.parts;
    const fromCaller = who === "caller";
    const turns = [...call.turns, { who, text }];
    const [hints, line, matched] = await Promise.all([
      // A model that fails costs its own hints and nothing else.
      fromCaller && think ? think(turns).catch(() => []) : [],
      fromCaller && improvise && agent === "decoy" ? improvise(turns).catch(() => null) : null,
      fromCaller && agent === "verifier" ? (word ?? checkWord?.(text) ?? null) : null,
    ]);
    if (this.over) return;
    const at = this.#now();
    if (matched === null) {
      const next = hear(log, { who, text, at }, hints);
      return this.#commit(line ? reword(next, line) : next);
    }
    // A real family word stays out of the log. Sample calls use made-up ones, which are fine to show.
    const shown = matched && word === undefined ? "(Said the family word.)" : text;
    const turn: Turn = { id: call.turns.length + 1, at, who, text: shown };
    return this.#commit(familyWord(record(log, turn, matched ? [] : hints), matched, at));
  }

  /** Adds new events one at a time, so each line appears as it is spoken. */
  async #commit(next: readonly CallEvent[]) {
    for (let i = this.#view.log.length; i < next.length; i++) {
      if (this.#closed) return;
      const event = next[i]!;
      this.#show({ live: null, log: next.slice(0, i + 1) });
      if (event.type === "action" && event.action.type === "warn") this.parts.warned?.(event.action);
      if (event.type === "turn" && event.turn.who === "agent") await this.#speak(event.turn.text, "agent");
    }
  }
}
