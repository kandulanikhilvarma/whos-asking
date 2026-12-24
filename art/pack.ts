/**
 * Turns rendered frames into what the site serves: stills, short loops and the film, for the site and for posts.
 *   FFMPEG=/path/to/ffmpeg npm run pack -- [stills|clips|film] [one clip]
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { CUTS, placed } from "./film/cuts.ts";
import { spokenFor } from "./film/sound.ts";

const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const OUT = "public/art";
const what = process.argv[2] ?? "all";
const want = (part: string) => what === "all" || what === part;
mkdirSync(OUT, { recursive: true });

const run = (...args: string[]) => execFileSync(FFMPEG, ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
const frames = (shot: string) => (existsSync(`art/out/${shot}`) ? readdirSync(`art/out/${shot}`).filter((f) => f.endsWith(".png")).sort() : []);
const picture = (from: string, to: string, width: number) => sharp(from).resize(width).webp({ quality: 80, effort: 6 }).toFile(`${OUT}/${to}.webp`);

/** Browsers pick the first type they can play, so both are made from the same frames. */
function encode(input: string[], to: string, crf: [vp9: number, h264: number]) {
  const even = ["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p"];
  run(...input, ...even, "-c:v", "libvpx-vp9", "-crf", `${crf[0]}`, "-b:v", "0", "-row-mt", "1", "-cpu-used", "2", "-an", `${OUT}/${to}.webm`);
  run(...input, ...even, "-c:v", "libx264", "-preset", "slow", "-crf", `${crf[1]}`, "-movflags", "+faststart", "-an", `${OUT}/${to}.mp4`);
}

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
  const WHO = { teller: "Narrator", office: "Caller", child: "Caller", agent: "Agent" };
  const HD = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
  mkdirSync("art/out/posts", { recursive: true });
  for (const [name, cut] of Object.entries(CUTS)) {
    const master = `art/out/film/${name}-master.mkv`;
    if (!existsSync(master)) {
      console.log(`${name}: not made yet. npm run film -- ${name}`);
      continue;
    }
    const lines = placed(cut).flatMap((s) =>
      s.lines.filter((l) => l.at >= s.from - 0.3).map((l) => ({ ...l, from: s.start - s.from + l.at, to: s.start - s.from + l.at + spokenFor(files[l.text]!) + 0.2 })),
    );
    const srt = lines.map((l, i) => `${i + 1}\n${stamp(l.from).replace(".", ",")} --> ${stamp(l.to).replace(".", ",")}\n${l.text}`);
    writeFileSync(`art/out/posts/${name}.srt`, `${srt.join("\n\n")}\n`);
    // Sites that take posts encode them again, so they get a better copy than the page does.
    run("-i", master, "-c:v", "libx264", "-preset", "slow", "-crf", "17", ...HD, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", `art/out/posts/${name}.mp4`);
    if (name === "film") {
      const cues = lines.map((l) => `${stamp(l.from)} --> ${stamp(l.to)}\n<v ${WHO[l.who]}>${l.text}</v>`);
      writeFileSync(`${OUT}/film.vtt`, `WEBVTT\n\n${cues.join("\n\n")}\n`);
      run("-i", master, "-c:v", "libx264", "-preset", "slow", "-crf", "24", ...HD, "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", `${OUT}/film.mp4`);
      run("-i", master, "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", "-tile-columns", "2", "-cpu-used", "4", ...HD, "-c:a", "libopus", "-b:a", "96k", `${OUT}/film.webm`);
      // GitHub won't play a video file inside a README, so that page gets a silent moving picture.
      run("-i", master, "-an", "-vf", "fps=12,scale=960:-2:flags=lanczos", "-c:v", "libwebp_anim", "-q:v", "50", "-compression_level", "4", "-loop", "0", "docs/pictures/film.webp");
      run("-ss", "1.4", "-i", master, "-frames:v", "1", "art/out/film/poster.png");
      await picture("art/out/film/poster.png", "film", 1280);
    }
    console.log(`${name} done`);
  }
}
