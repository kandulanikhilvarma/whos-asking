export const RATE = 16000;
/** 32 ms, the only frame size the voice detector takes at this rate. */
export const FRAME = 512;

const START = 0.5;
const STOP = 0.35;
/** Frames kept from before speech was noticed, so first sounds aren't clipped. */
const LEAD = 8;
const PAUSE = 18;
const SHORTEST = 6;
/** The speech model is weaker on long clips, and a warning can't wait for a monologue to finish. */
const LONGEST = 280;

/** Cuts a stream of frames into stretches of speech, one per breath or pause. */
export class Segmenter {
  speaking = false;
  #kept: Float32Array[] = [];
  #loud = 0;
  #quiet = 0;

  /** Returns a finished stretch when this frame ends one. */
  push(frame: Float32Array, chance: number): Float32Array | null {
    this.#kept.push(frame);
    if (!this.speaking) {
      if (chance < START) {
        if (this.#kept.length > LEAD) this.#kept.shift();
        return null;
      }
      this.speaking = true;
    }
    if (chance >= STOP) {
      this.#loud++;
      this.#quiet = 0;
    } else this.#quiet++;
    return this.#quiet >= PAUSE || this.#kept.length >= LONGEST ? this.flush() : null;
  }

  flush(): Float32Array | null {
    const enough = this.#loud >= SHORTEST;
    const frames = this.#kept;
    this.speaking = false;
    this.#kept = [];
    this.#loud = 0;
    this.#quiet = 0;
    if (!enough) return null;
    const out = new Float32Array(frames.length * FRAME);
    frames.forEach((f, i) => out.set(f, i * FRAME));
    return out;
  }
}
