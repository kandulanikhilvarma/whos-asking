import type { Region, Who } from "../core/types.ts";
import type { Voice } from "./session.ts";
import clips from "../content/clips.json" with { type: "json" };
import { kept } from "./store.ts";

const words = (text: string) => text.split(/\s+/).length;
const readingTime = (text: string) => 500 + words(text) * 290;

let voices: Promise<SpeechSynthesisVoice[]> | null = null;
function allVoices(): Promise<SpeechSynthesisVoice[]> {
  return (voices ??= new Promise((done) => {
    const now = speechSynthesis.getVoices();
    if (now.length) return done(now);
    const give = () => done(speechSynthesis.getVoices());
    speechSynthesis.addEventListener("voiceschanged", give, { once: true });
    setTimeout(give, 800);
  }));
}

export async function englishVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!("speechSynthesis" in globalThis)) return [];
  return (await allVoices()).filter((v) => v.lang.toLowerCase().startsWith("en"));
}

/** What we recorded ahead of time, by the exact words spoken. */
const RECORDED: Partial<Record<string, string>> = clips;

/**
 * Plays our recording of a line if there is one, then a live voice if the visitor brought a key, then the
 * browser's own voice. With none of those it holds the caption for reading time.
 */
export class BrowserVoice implements Voice {
  #cut: (() => void) | null = null;
  #turn = 0;

  constructor(
    private region: Region,
    private live?: (text: string, who: Who) => Promise<Blob | null>,
  ) {}

  async speak(text: string, who: Who): Promise<void> {
    this.stop();
    const turn = this.#turn;
    if (!kept.get().voice) {
      const clip = RECORDED[text];
      if (clip && (await this.#play(clip))) return;
      const made = clip ? null : await this.live?.(text, who);
      if (turn !== this.#turn) return;
      if (made && (await this.#play(URL.createObjectURL(made)))) return;
    }
    if (turn === this.#turn) await this.#say(text, who);
  }

  stop() {
    this.#turn++;
    this.#cut?.();
    this.#cut = null;
  }

  #until(limit: number, start: (done: () => void) => void, cleanup: () => void): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.#cut = null;
        cleanup();
        resolve();
      };
      // Some browsers never report the end of speech.
      const timer = setTimeout(done, limit);
      this.#cut = done;
      start(done);
    });
  }

  async #play(clip: string): Promise<boolean> {
    const audio = new Audio(clip);
    let failed = false;
    await this.#until(
      45_000,
      (done) => {
        audio.onended = done;
        audio.onerror = () => {
          failed = true;
          done();
        };
        audio.play().catch(() => {
          failed = true;
          done();
        });
      },
      () => {
        audio.pause();
        if (clip.startsWith("blob:")) URL.revokeObjectURL(clip);
      },
    );
    return !failed;
  }

  async #say(text: string, who: Who) {
    const list = await englishVoices();
    if (!list.length) return this.#until(readingTime(text), () => {}, () => {});
    const local = list.filter((v) => v.lang.replace("_", "-") === `en-${this.region}`);
    const pool = local.length > 1 ? local : list;
    const chosen = list.find((v) => v.voiceURI === kept.get().voice) ?? pool[0]!;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = who === "agent" ? chosen : (pool.find((v) => v !== chosen) ?? chosen);
    if (who !== "agent" && utterance.voice === chosen) utterance.pitch = 0.75;
    await this.#until(
      readingTime(text) * 2.2 + 2500,
      (done) => {
        utterance.onend = done;
        utterance.onerror = done;
        speechSynthesis.speak(utterance);
      },
      () => speechSynthesis.cancel(),
    );
  }
}

/** For pasted text and tests: nothing is spoken and nothing waits. */
export const SILENT: Voice = { speak: async () => {}, stop() {} };
