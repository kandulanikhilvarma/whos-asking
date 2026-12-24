/**
 * The film's sound: the voices, the things in the hallway and the music. All of it is worked out here from numbers, so nothing needs a licence.
 * 80 beats a minute. Every scene starts on a beat.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { BEAT, type Placed } from "./cuts.ts";

const SR = 48000;
const TAU = 2 * Math.PI;
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
type Wave = (t: number) => number;
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function readVoice(path: string): { rate: number; data: Float32Array } {
  const b = readFileSync(path);
  let at = 12;
  let [kind, rate] = [1, 24000];
  while (at < b.length) {
    const id = b.toString("ascii", at, at + 4);
    const size = b.readUInt32LE(at + 4);
    if (id === "fmt ") [kind, rate] = [b.readUInt16LE(at + 8), b.readUInt32LE(at + 12)];
    if (id === "data") {
      const body = b.subarray(at + 8, at + 8 + size);
      const wide = kind === 3 ? 4 : 2;
      const data = Float32Array.from({ length: Math.floor(body.length / wide) }, (_, i) => (wide === 4 ? body.readFloatLE(i * 4) : body.readInt16LE(i * 2) / 32768));
      return { rate, data };
    }
    at += 8 + size + (size % 2);
  }
  throw new Error(`No sound in ${path}`);
}

/** How long someone is really speaking for: the file's length without the quiet at its end. */
export function spokenFor(path: string): number {
  const { rate, data } = readVoice(path);
  let last = data.length - 1;
  while (last > 0 && Math.abs(data[last]!) < 0.012) last--;
  return last / rate;
}

/** The narrow sound of a phone line: little below 350 Hz, little above 3 kHz, pushed slightly. */
function throughPhone(data: Float32Array, rate: number): Float32Array {
  const low = Math.exp((-TAU * 350) / rate);
  const high = 1 - Math.exp((-TAU * 3000) / rate);
  let sound = data;
  for (let pass = 0; pass < 2; pass++) {
    let [was, hp, lp] = [0, 0, 0];
    sound = sound.map((v) => {
      hp = low * (hp + v - was);
      was = v;
      lp += high * (hp - lp);
      return lp;
    });
  }
  return sound.map((v) => Math.tanh(v * 2.6) * 0.62);
}

/** Two chords for each scene, and which players are in the room. */
interface Mood {
  chords: number[][];
  pulse?: number;
  pluck?: number;
  pad?: number;
  bass?: number;
  drum?: number;
}
const Dm = [50, 57, 62, 65, 69];
const Bb = [46, 53, 58, 62, 65];
const F = [53, 57, 60, 65, 69];
const C = [48, 55, 60, 64, 67];
const Gm = [43, 55, 58, 62, 67];
const MOODS: Record<string, Mood> = {
  ring: { chords: [Dm], pulse: 0.5 },
  caller: { chords: [Dm, Dm, Gm, Bb], pulse: 1, pad: 0.6 },
  cost: { chords: [Bb, Gm, Dm, Dm], pulse: 0.7, pad: 0.8, bass: 0.8 },
  meet: { chords: [F, C, Bb], pluck: 0.8, pad: 0.8, bass: 0.8 },
  call: { chords: [Dm, Bb, F, C], pluck: 0.75, pad: 0.45, bass: 0.9, drum: 0.8 },
  bell: { chords: [] },
  shut: { chords: [Bb, C, F], pad: 0.9, bass: 0.6 },
  family: { chords: [Dm, Bb, Gm, Dm], pad: 0.8, pulse: 0.55 },
  six: { chords: [Bb, C, F], pluck: 1, bass: 1, drum: 1, pad: 0.5 },
  proof: { chords: [F, C, Dm, Bb], pluck: 0.8, bass: 0.9, drum: 0.9, pad: 0.5 },
  close: { chords: [Bb, C, F, F], pluck: 0.6, pad: 1, bass: 0.7 },
};

export function makeSound(scenes: readonly Placed[], files: Record<string, string>, loud: number, to: string) {
  const seconds = scenes.reduce((sum, s) => sum + s.seconds, 0);
  const length = Math.ceil(seconds * SR);
  const bus = () => [new Float32Array(length), new Float32Array(length)] as const;
  const [music, things, voices, air] = [bus(), bus(), bus(), bus()];
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;

  const put = (where: ReturnType<typeof bus>, at: number, secs: number, pan: number, echo: number, wave: Wave) => {
    const from = Math.round(at * SR);
    const [l, r] = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
    for (let i = Math.max(0, -from); i < secs * SR && from + i < length; i++) {
      const v = wave(i / SR);
      where[0][from + i]! += v * l;
      where[1][from + i]! += v * r;
      air[0][from + i]! += v * l * echo;
      air[1][from + i]! += v * r * echo;
    }
  };
  const fade = (t: number, secs: number, a = 0.01, b = 0.05) => Math.min(1, t / a, Math.max(0, (secs - t) / b));
  /** Struck metal: partials that don't line up, dying away at different speeds. */
  const metal = (pitch: number, dies: number): Wave => (t) =>
    [1, 2.76, 5.4, 8.9].reduce((sum, ratio, i) => sum + (Math.sin(TAU * pitch * ratio * t) * Math.exp(-t * dies * (1 + i * 0.9))) / (i + 1.4), 0);
  const thud = (pitch: number, dies: number): Wave => (t) => Math.sin(TAU * (pitch * t + (pitch * 0.9 * (1 - Math.exp(-t * 32))) / 32)) * Math.exp(-t * dies);
  const hiss = (dies: number, bright: number): Wave => {
    let last = 0;
    return (t) => {
      last += bright * (noise() - last);
      return last * Math.exp(-t * dies);
    };
  };
  const pluck = (note: number): Wave => {
    const f = hz(note);
    return (t) => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 16) * Math.sin(TAU * 3 * f * t)) + 0.25 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 6)) * Math.exp(-t * 4.2) * Math.min(1, t / 0.003);
  };

  // --- music
  for (const scene of scenes) {
    const mood = MOODS[scene.id]!;
    const beats = Math.round(scene.seconds / BEAT);
    const first = Math.round(scene.from / BEAT);
    // The music in "call" stops dead a beat early. That silence is what makes the bell land.
    const stop = scene.id === "call" ? beats - 1 : beats;
    for (let b = 0; b < stop && mood.chords.length; b++) {
      const at = scene.start + b * BEAT;
      const step = b + first;
      const chord = mood.chords[Math.floor(step / 4) % mood.chords.length]!;
      if (mood.pulse) {
        const amp = mood.pulse * (0.75 + (0.35 * b) / beats);
        put(music, at, 0.5, 0, 0.1, (t) => amp * 0.34 * thud(48, 9)(t));
        put(music, at + 0.22, 0.4, 0, 0.1, (t) => amp * 0.2 * thud(44, 11)(t));
      }
      if (mood.pad && (step % 4 === 0 || b === 0)) {
        const long = Math.min(4 - (step % 4), stop - b) * BEAT + (stop === beats ? 0.5 : 0);
        for (const [i, note] of chord.slice(1).entries())
          for (const detune of [-0.06, 0.07])
            put(music, at, long, i % 2 ? 0.55 : -0.55, 0.5, (t) => {
              const p = TAU * hz(note + detune) * t;
              return mood.pad! * 0.021 * (Math.sin(p) + 0.42 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p)) * fade(t, long, 0.25, 0.45);
            });
      }
      if (mood.bass && step % 2 === 0) {
        const f = hz(chord[0]! - 12);
        put(music, at, 1.3, 0, 0, (t) => mood.bass! * 0.17 * (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * 2 * f * t)) * Math.exp(-t * 2.2) * Math.min(1, t / 0.008));
      }
      if (mood.pluck)
        for (const [half, pick] of [[0, 2], [0.5, 4]] as const) {
          const note = chord[(pick + step) % chord.length]! + 12;
          put(music, at + half * BEAT, 1.2, half ? 0.35 : -0.3, 0.45, (t) => mood.pluck! * 0.085 * pluck(note)(t));
        }
      if (mood.drum) {
        if (step % 2 === 0) put(music, at, 0.4, 0, 0.05, (t) => mood.drum! * 0.3 * thud(52, 11)(t));
        else put(music, at, 0.22, 0.05, 0.25, ((h) => (t: number) => mood.drum! * 0.16 * h(t))(hiss(24, 0.5)));
        for (const half of [0, 0.5]) put(music, at + half * BEAT, 0.08, half ? 0.4 : 0.25, 0.1, ((h) => (t: number) => mood.drum! * (half ? 0.06 : 0.035) * h(t))(hiss(70, 0.95)));
      }
    }
  }

  // --- things you can see
  const sweep = (at: number, secs: number, amp: number) => {
    let last = 0;
    put(things, at, secs, 0, 0.4, (t) => {
      const u = t / secs;
      last += (0.03 + 0.35 * u) * (noise() - last);
      return last * amp * u * u;
    });
  };
  for (const [i, scene] of scenes.entries()) {
    const at = scene.start;
    const said = scene.lines.map((l) => ({ ...l, at: l.at - scene.from + at })).filter((l) => l.at >= at - 0.3);
    if (i && !["bell", "call", "shut", "six"].includes(scene.id)) sweep(at - 0.35, 0.35, 0.34);
    if (scene.id === "ring") for (let hit = 0; hit < 1.5; hit += 0.05) put(things, at + hit, 0.45, 0.25, 0.25, ((m) => (t: number) => 0.12 * m(t))(metal(hit % 0.1 < 0.049 ? 1180 : 1410, 9)));
    if (scene.id === "caller")
      for (const line of said.slice(0, 2)) {
        put(things, line.at + 0.35, 0.7, 0.4, 0.5, (t) => 0.05 * Math.sin(TAU * (210 + 60 * Math.sin(t * 9)) * t) * Math.sin(TAU * 23 * t) * fade(t, 0.7, 0.2, 0.3));
        put(things, line.at + 0.95, 0.5, 0.4, 0.5, (t) => 0.3 * thud(70, 12)(t));
      }
    if (scene.id === "cost") {
      put(things, at, 1.6, 0, 0.5, (t) => 0.55 * thud(41, 3)(t));
      for (let k = 0; k < 22; k++) put(things, at + 0.3 + 1.9 * (1 - (1 - k / 22) ** 0.3), 0.04, 0, 0.1, (t) => 0.09 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 130));
    }
    if (scene.id === "meet") {
      const opens = said[0]!.at + spokenFor(files[said[0]!.text]!) - 0.1;
      put(things, opens, 0.12, 0.6, 0.4, (t) => 0.3 * metal(1700, 60)(t));
      put(things, opens + 0.09, 0.2, 0.6, 0.4, (t) => 0.3 * thud(130, 28)(t));
      sweep(opens + 0.1, 0.8, 0.22);
    }
    if (scene.id === "call")
      for (const [n, quote] of [[0, "power will be disconnected"], [1, "no time"], [2, "pay ten rupees"]] as const) {
        const line = scene.lines[n]!;
        const heard = at - scene.from + line.at + (spokenFor(files[line.text]!) * (line.text.indexOf(quote) + quote.length)) / line.text.length;
        if (heard < at) continue;
        for (const [k, note] of [77, 81].entries()) put(things, heard - 0.05 + k * 0.09, 0.9, 0.2, 0.5, (t) => 0.13 * pluck(note)(t));
        if (n !== 1) put(things, heard + 0.45, 0.8, 0, 0.4, (t) => (n === 2 ? 0.6 : 0.3) * thud(n === 2 ? 50 : 66, 7)(t));
      }
    if (scene.id === "bell") put(things, at + 0.1, 2.9, 0.3, 0.9, (t) => 0.27 * metal(2090, 1.7)(t));
    if (scene.id === "shut") {
      put(things, at + 0.72, 1.2, 0.1, 0.9, (t) => 0.95 * thud(56, 7)(t));
      put(things, at + 0.72, 0.16, 0.1, 0.6, ((h) => (t: number) => 0.5 * h(t))(hiss(40, 0.4)));
      put(things, at + 0.8, 0.2, 0.4, 0.5, (t) => 0.13 * metal(2300, 40)(t));
      put(things, at + 2.3, 0.9, 0, 0.4, (t) => 0.55 * thud(48, 6)(t));
    }
    if (scene.id === "family")
      for (const [k, pitch] of [3100, 2700, 3400, 2900].entries()) put(things, at + 0.72 + k * 0.05, 0.5, 0.4, 0.6, (t) => 0.1 * metal(pitch, 15)(t));
    if (scene.id === "six") [65, 69, 72, 74, 77, 81].forEach((note, k) => put(things, at + k * 0.375, 1.2, -0.5 + k * 0.2, 0.5, (t) => 0.2 * pluck(note)(t)));
    if (scene.id === "proof") {
      const long = spokenFor(files[said[0]!.text]!);
      for (const [from, count] of [[0.8, 13], [long * 0.8, 11]] as const)
        for (let k = 0; k < count; k++) put(things, at + from - 0.5 + k * 0.075, 0.2, 0.4, 0.2, (t) => 0.06 * pluck(84 + (k % 5))(t));
    }
    if (scene.id === "close") put(things, said[1]!.at - 0.05, 2.6, 0.2, 0.9, (t) => 0.12 * metal(2090, 1.8)(t));

    // --- voices
    for (const line of said) {
      const { rate, data } = readVoice(files[line.text]!);
      const far = line.who === "office" || line.who === "child";
      const sound = far ? throughPhone(data, rate) : data;
      put(voices, line.at, sound.length / rate, far ? 0.12 : 0, far ? 0.03 : 0.05, (t) => {
        const x = t * rate;
        const n = Math.floor(x);
        return (far ? 1.4 : 0.95) * mixTo(sound[n] ?? 0, sound[n + 1] ?? 0, x - n);
      });
    }
  }

  // --- a small room: four delays that feed themselves, then two that spread
  const wet = air.map((side, ear) => {
    const input = Float32Array.from(side);
    let sum = new Float32Array(length);
    for (const ms of [29.7, 37.1, 41.1, 43.7]) {
      const d = Math.round(((ms + ear * 0.7) / 1000) * SR);
      const line = new Float32Array(length);
      let dull = 0;
      for (let i = 0; i < length; i++) {
        const back = i >= d ? line[i - d]! : 0;
        dull += 0.42 * (back - dull);
        line[i] = input[i]! + dull * 0.84;
        sum[i]! += line[i]! * 0.25;
      }
    }
    for (const ms of [5, 1.7]) {
      const d = Math.round((ms / 1000) * SR);
      const spread = new Float32Array(length);
      for (let i = 0; i < length; i++) spread[i] = -0.7 * sum[i]! + (i >= d ? sum[i - d]! + 0.7 * spread[i - d]! : 0);
      sum = spread;
    }
    return sum;
  });

  // --- the music steps back while someone speaks
  let duck = 0;
  const mixed = new Float32Array(length * 2);
  for (let i = 0; i < length; i++) {
    const talk = Math.min(1, Math.max(Math.abs(voices[0][i]!), Math.abs(voices[1][i]!)) * 9);
    duck += (talk - duck) * (talk > duck ? 0.0009 : 0.00006);
    const gain = 1 - 0.55 * duck;
    const end = Math.min(1, (length - i) / (1.1 * SR));
    for (const ear of [0, 1] as const) mixed[i * 2 + ear] = (music[ear][i]! * gain + things[ear][i]! + voices[ear][i]! * 1.15 + wet[ear]![i]! * 0.42 * (1 - 0.3 * duck)) * end;
  }

  const raw = `${to}.raw.wav`;
  writeFileSync(raw, wav(mixed));
  const gain = loud - measure(raw).loud;
  const made = spawnSync(FFMPEG, ["-y", "-loglevel", "error", "-i", raw, "-af", `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:level=false:attack=3:release=60,aresample=${SR}`, "-c:a", "pcm_s16le", to]);
  if (made.status !== 0) throw new Error(made.stderr.toString());
  return measure(to);
}
const mixTo = (a: number, b: number, x: number) => a + (b - a) * x;

function wav(sound: Float32Array): Buffer {
  const head = Buffer.alloc(44);
  const size = sound.length * 4;
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + size, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(3, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(SR, 24);
  head.writeUInt32LE(SR * 8, 28);
  head.writeUInt16LE(8, 32);
  head.writeUInt16LE(32, 34);
  head.write("data", 36);
  head.writeUInt32LE(size, 40);
  return Buffer.concat([head, Buffer.from(sound.buffer)]);
}

/** Loudness over the whole file, and its highest true peak. */
export function measure(path: string): { loud: number; peak: number } {
  const text = spawnSync(FFMPEG, ["-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr.toString().split("Summary:").at(-1)!;
  return { loud: Number(/I:\s+(-?[\d.]+) LUFS/.exec(text)![1]), peak: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(text)![1]) };
}
