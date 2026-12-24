import { FILM, type FilmScene } from "../../content/film.ts";

export const RATE = 30;
export const BEAT = 0.75;

export interface Cut {
  size: [width: number, height: number];
  /** Loudness to aim for, in LUFS. */
  loud: number;
  /** Scene names in order. A number starts that scene part of the way in, in seconds. */
  scenes: readonly (string | [id: string, from: number])[];
}

export const CUTS: Record<string, Cut> = {
  /** The whole film, for the site and for wide posts. */
  film: { size: [1920, 1080], loud: -16, scenes: FILM.map((s) => s.id) },
  /** Half the length and laid out again for a phone held upright. */
  tall: { size: [1080, 1350], loud: -14, scenes: ["ring", "caller", "cost", "meet", ["call", 7.5], "bell", "shut", "close"] },
};

export interface Placed extends FilmScene {
  start: number;
  from: number;
}

export function placed(cut: Cut): Placed[] {
  let start = 0;
  return cut.scenes.map((entry) => {
    const [id, from] = typeof entry === "string" ? [entry, 0] : entry;
    const scene = FILM.find((s) => s.id === id);
    if (!scene) throw new Error(`No scene called ${id}`);
    const seconds = scene.seconds - from;
    const out = { ...scene, start, from, seconds };
    start += seconds;
    return out;
  });
}
