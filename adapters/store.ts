import { AGENTS } from "../core/agents.ts";
import type { AgentId, CallEvent, Region } from "../core/types.ts";
import type { Part } from "./models.ts";
import type { WordHash } from "./word.ts";

const KEY = "whos-asking";

export interface Contact {
  name: string;
  number: string;
}
export interface KeptCall {
  id: string;
  savedAt: string;
  log: CallEvent[];
}
export interface Kept {
  region: Region;
  agent: AgentId;
  size: "normal" | "large" | "larger";
  still: boolean;
  voice: string | null;
  parts: Part[];
  word: WordHash | null;
  contacts: Contact[];
  calls: KeptCall[];
}

const FRESH: Kept = { region: "US", agent: "listener", size: "normal", still: false, voice: null, parts: [], word: null, contacts: [], calls: [] };
const MOST_CALLS = 50;

/** Everything the site remembers, all of it in this browser. */
class Store {
  #now: Kept | null = null;
  #watching = new Set<() => void>();
  /** False when the browser refuses storage, as some private windows do. */
  saves = true;

  readonly get = (): Kept => (this.#now ??= this.#read());
  readonly fresh = () => FRESH;
  readonly subscribe = (f: () => void) => {
    this.#watching.add(f);
    return () => void this.#watching.delete(f);
  };

  #read(): Kept {
    const guess: Kept = { ...FRESH, region: /Calcutta|Kolkata/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "IN" : "US" };
    try {
      const old = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Kept> | null;
      if (!old || typeof old !== "object") return guess;
      const next = { ...guess, ...old };
      if (!Object.hasOwn(AGENTS, next.agent)) next.agent = guess.agent;
      for (const list of ["parts", "contacts", "calls"] as const) if (!Array.isArray(next[list])) next[list] = [];
      return next;
    } catch {
      return guess;
    }
  }

  set(change: Partial<Kept>) {
    this.#now = { ...this.get(), ...change };
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#now));
      this.saves = true;
    } catch {
      this.saves = false;
    }
    this.#show();
  }

  keepCall(log: CallEvent[]) {
    const call: KeptCall = { id: crypto.randomUUID(), savedAt: new Date().toISOString(), log };
    this.set({ calls: [call, ...this.get().calls].slice(0, MOST_CALLS) });
  }

  /** Settings, contacts, the word, saved calls and downloaded models. */
  async wipe() {
    try {
      localStorage.removeItem(KEY);
      for (const name of await caches.keys()) await caches.delete(name);
    } finally {
      this.#now = this.#read();
      this.#show();
    }
  }

  #show() {
    const { size, still } = this.get();
    const page = document.documentElement.dataset;
    page.size = size;
    if (still) page.still = "";
    else delete page.still;
    for (const f of this.#watching) f();
  }
}

export const kept = new Store();
