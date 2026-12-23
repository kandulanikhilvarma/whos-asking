/**
 * Turns rendered frames into what the site serves: stills, short loops and the film with its sound and captions.
 *   FFMPEG=/path/to/ffmpeg npm run pack -- [stills|clips|film] [one clip]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { FILM, FILM_SECONDS } from "../content/film.ts";

const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const OUT = "public/art";
const RATE = 24000;
const what = process.argv[2] ?? "all";
const want = (part: string) => what === "all" || what === part;
mkdirSync(OUT, { recursive: true });

const run = (...args: string[]) => execFileSync(FFMPEG, ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
const frames = (shot: string) => (existsSync(`art/out/${shot}`) ? readdirSync(`art/out/${shot}`).filter((f) => f.endsWith(".png")).sort() : []);
const picture = (from: string, to: string, width: number) => sharp(from).resize(width).webp({ quality: 80, effort: 6 }).toFile(`${OUT}/${to}.webp`);

/** Browsers pick the first type they can play, so both are made from the same frames. */
function encode(input: string[], to: string, crf: [vp9: number, h264: number], sound: string[] = []) {
  const [webmSound, mp4Sound] = sound.length ? [["-c:a", "libopus", "-b:a", "64k"], ["-c:a", "aac", "-b:a", "96k"]] : [["-an"], ["-an"]];
  const even = ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p"];
  run(...input, ...sound, ...even, "-c:v", "libvpx-vp9", "-crf", `${crf[0]}`, "-b:v", "0", "-row-mt", "1", "-cpu-used", "2", ...webmSound!, `${OUT}/${to}.webm`);
  run(...input, ...sound, ...even, "-c:v", "libx264", "-preset", "slow", "-crf", `${crf[1]}`, "-movflags", "+faststart", ...mp4Sound!, `${OUT}/${to}.mp4`);
}

/** The voice files are plain PCM or float WAVs. Returns samples between -1 and 1. */
function readWav(path: string): Float32Array {
  const b = readFileSync(path);
  let at = 12;
  let kind = 1;
  while (at < b.length) {
    const id = b.toString("ascii", at, at + 4);
    const size = b.readUInt32LE(at + 4);
    if (id === "fmt ") kind = b.readUInt16LE(at + 8);
    if (id === "data") {
      const data = b.subarray(at + 8, at + 8 + size);
      const wide = kind === 3 ? 4 : 2;
      return Float32Array.from({ length: Math.floor(data.length / wide) }, (_, i) => (wide === 4 ? data.readFloatLE(i * 4) : data.readInt16LE(i * 2) / 32768));
    }
    at += 8 + size + (size % 2);
  }
  throw new Error(`No sound in ${path}`);
}

function writeWav(path: string, sound: Float32Array) {
  const b = Buffer.alloc(44 + sound.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + sound.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(sound.length * 2, 40);
  sound.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  writeFileSync(path, b);
}

/** Struck metal: a few partials that don't line up, dying away at different speeds. */
const struck = (t: number, pitch: number, fade: number) =>
  t < 0 ? 0 : [1, 2.76, 5.4].reduce((sum, ratio, i) => sum + (Math.sin(2 * Math.PI * pitch * ratio * t) * Math.exp(-t * fade * (1 + i))) / (i + 1.5), 0);

const stamp = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);

if (want("stills")) {
  for (const [from, to] of [["hero", "hero"], ["hero-night", "hero-night"]] as const) {
    const first = frames(from)[0];
    if (!first) continue;
    await picture(`art/out/${from}/${first}`, to, 1200);
    await picture(`art/out/${from}/${first}`, `${to}-600`, 600);
  }
}

if (want("clips")) {
  for (const shot of ["peephole", "glass", "bell", "chain", "false-door", "lock", "hero"].filter((s) => !process.argv[3] || s === process.argv[3])) {
    const all = frames(shot);
    const needed = shot === "hero" ? 96 : 60;
    if (all.length < needed) {
      console.log(`${shot}: ${all.length} of ${needed} frames, left for later`);
      continue;
    }
    if (shot !== "hero") await picture(`art/out/${shot}/${all[Math.floor(needed * 0.55)]}`, shot, 720);
    encode(["-framerate", "24", "-i", `art/out/${shot}/%04d.png`], shot, shot === "hero" ? [40, 27] : [38, 25]);
    console.log(`${shot} done`);
  }
}

if (want("film")) {
  const files: Record<string, string> = JSON.parse(readFileSync("art/out/film/lines.json", "utf8")).files;
  const sound = new Float32Array(FILM_SECONDS * RATE);
  const mix = (at: number, seconds: number, wave: (t: number) => number) => {
    const from = Math.round(at * RATE);
    for (let i = 0; i < seconds * RATE && from + i < sound.length; i++) sound[from + i]! += wave(i / RATE);
  };
  const cues: string[] = [];
  const list: string[] = [];
  let start = 0;
  for (const scene of FILM) {
    const all = frames(`film-${scene.id}`);
    if (all.length < scene.seconds * 12) throw new Error(`film-${scene.id}: ${all.length} of ${scene.seconds * 12} frames`);
    for (const f of all) list.push(`file '../film-${scene.id}/${f}'`, `duration ${1 / 12}`);

    // Two hammers on two bells, a second and a half on, the same off: the phone shakes to the same beat.
    if (scene.id === "ring")
      for (let ring = 0; ring < scene.seconds; ring += 3)
        for (let hit = 0; hit < 1.5; hit += 0.05) mix(start + ring + hit, 0.35, (t) => 0.05 * struck(t, hit % 0.1 < 0.049 ? 1180 : 1410, 9) * (ring ? 0.45 : 1));
    if (scene.id === "bell") mix(start + 0.55, 2.4, (t) => 0.3 * struck(t, 2090, 2.2));
    if (scene.id === "chain") mix(start + 1.1, 0.5, (t) => 0.09 * struck(t, 3100, 16) + 0.08 * struck(t - 0.05, 2700, 18));
    if (scene.id === "shut") mix(start + 1.65, 0.6, (t) => 0.5 * Math.sin(2 * Math.PI * (62 + 40 * Math.exp(-t * 30)) * t) * Math.exp(-t * 14));

    for (const line of scene.lines) {
      const voice = readWav(files[line.text]!);
      const at = start + line.at;
      mix(at, voice.length / RATE, (t) => 0.9 * (voice[Math.round(t * RATE)] ?? 0));
      const who = { teller: "Narrator", office: "Caller", child: "Caller", agent: "Agent" }[line.who];
      cues.push(`${stamp(at)} --> ${stamp(at + voice.length / RATE + 0.3)}\n<v ${who}>${line.text}</v>`);
    }
    start += scene.seconds;
  }
  writeFileSync(`${OUT}/film.vtt`, `WEBVTT\n\n${cues.join("\n\n")}\n`);
  writeWav("art/out/film/sound.wav", sound);
  writeFileSync("art/out/film/frames.txt", list.join("\n"));
  encode(["-f", "concat", "-safe", "0", "-i", "art/out/film/frames.txt"], "film", [36, 24], ["-i", "art/out/film/sound.wav", "-r", "24", "-shortest"]);
  const chain = frames("film-chain");
  await picture(`art/out/film-chain/${chain[Math.floor(chain.length * 0.3)]}`, "film", 960);
  console.log("film done");
}
