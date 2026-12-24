/**
 * Makes the film from its script, the rendered shots and the captured screens.
 *   npm run film                      the whole film, for the site and for posts
 *   npm run film -- tall              the short upright one
 *   npm run film -- film --stills 3   one picture every 3 seconds, to look at before the long wait
 *   npm run film -- film --at 1,4.5   pictures at these seconds only
 *   npm run film -- film --sound      only the sound
 * Before it: npm run record, art/render.sh film, npm run screens
 */
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp, { type OverlayOptions } from "sharp";
import { ABOUT, ORDER } from "../../content/agents.ts";
import { FILM } from "../../content/film.ts";
import { SITE } from "../../content/site.ts";
import { AGENTS } from "../../core/agents.ts";
import { CUTS, placed, RATE } from "./cuts.ts";
import { makeSound, spokenFor } from "./sound.ts";

const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const HOLD = "art/out/film";
const args = process.argv.slice(2);
const name = args[0] && !args[0].startsWith("--") ? args[0] : "film";
const cut = CUTS[name];
if (!cut) throw new Error(`No cut called ${name}. There is ${Object.keys(CUTS).join(" and ")}.`);
const after = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const every = Number(after("--stills") ?? 0);
const [W, H] = cut.size;
const scenes = placed(cut);
const seconds = scenes.reduce((sum, s) => sum + s.seconds, 0);
const ffmpeg = (...a: string[]) => execFileSync(FFMPEG, ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });

const { files } = JSON.parse(readFileSync(`${HOLD}/lines.json`, "utf8")) as { files: Record<string, string> };
const long = Object.fromEntries(Object.entries(files).map(([text, file]) => [text, spokenFor(file)]));
for (const s of FILM)
  for (const [i, line] of s.lines.entries()) {
    const end = line.at + long[line.text]!;
    const next = s.lines[i + 1]?.at ?? s.seconds;
    if (end > next) console.log(`LATE ${s.id}: "${line.text}" ends at ${end.toFixed(2)}, next at ${next}`);
  }

const stills = after("--at")?.split(",").map(Number) ?? (every ? Array.from({ length: Math.floor(seconds / every) }, (_, i) => (i + 0.5) * every) : []);
if (!stills.length) {
  const heard = makeSound(scenes, files, cut.loud, `${HOLD}/${name}.wav`);
  console.log(`sound: ${heard.loud} LUFS, peak ${heard.peak} dB`);
}
if (args.includes("--sound")) process.exit();

// Smaller copies of the rendered frames: the browser opens these faster.
const shots = ["night-ring", "night-push", "night-near", "night-bell", "night-shut", "night-strain", ...ORDER.map((id) => ABOUT[id].shot)];
const frames: Record<string, number> = {};
for (const shot of shots) {
  const from = `art/out/${shot}`;
  const all = existsSync(from) ? readdirSync(from).filter((f) => f.endsWith(".png")).sort() : [];
  if (!all.length) {
    if (!stills.length) throw new Error(`${from} is empty. Run art/render.sh film, and clips for the six agents.`);
    console.log(`${shot} is not rendered yet`);
  }
  frames[shot] = all.length || 1;
  mkdirSync(`${HOLD}/frames/${shot}`, { recursive: true });
  for (const f of all) {
    const to = `${HOLD}/frames/${shot}/${f.replace("png", "jpg")}`;
    if (!existsSync(to) || statSync(to).mtimeMs < statSync(`${from}/${f}`).mtimeMs) await sharp(`${from}/${f}`).jpeg({ quality: 95, chromaSubsampling: "4:4:4" }).toFile(to);
  }
}

const film = {
  size: cut.size,
  frames,
  screens: JSON.parse(readFileSync(`${HOLD}/screens.json`, "utf8")),
  address: SITE.url.replace("https://", ""),
  agents: ORDER.map((id) => ({ name: AGENTS[id].name, shot: ABOUT[id].shot, stands: ABOUT[id].stands })),
  lines: Object.fromEntries(FILM.map((s) => [s.id, s.lines.map((l) => ({ ...l, len: long[l.text]! }))])),
  scenes: scenes.map((s) => ({ ...s, lines: s.lines.map((l) => ({ ...l, len: long[l.text]! })) })),
};
type Stage = Window & { ready(f: unknown): Promise<void>; draw(t: number): Promise<void> };

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--allow-file-access-from-files"] });
async function open() {
  const page = await browser.newPage({ viewport: { width: W, height: H }, colorScheme: "light" });
  page.on("pageerror", (e) => console.log("PAGE", e.message));
  await page.goto(pathToFileURL("art/film/stage.html").href);
  await page.evaluate((f) => (window as unknown as Stage).ready(f), film);
  return async (t: number) => {
    await page.evaluate((at) => (window as unknown as Stage).draw(at), t);
    return page.screenshot({ type: "jpeg", quality: 96 });
  };
}

if (stills.length) {
  const picture = await open();
  const wide = Math.min(6, stills.length);
  const [w, h] = stills.length > 9 ? [Math.round(W / 4), Math.round(H / 4)] : [Math.round(W / 2.5), Math.round(H / 2.5)];
  const cells: OverlayOptions[] = [];
  mkdirSync(`${HOLD}/stills`, { recursive: true });
  for (const t of stills) {
    const input = await picture(t);
    writeFileSync(`${HOLD}/stills/${name}-${t.toFixed(2)}.jpg`, input);
    cells.push({ input: await sharp(input).resize(w, h).toBuffer(), left: (cells.length % wide) * (w + 6), top: Math.floor(cells.length / wide) * (h + 6) });
  }
  await sharp({ create: { width: wide * (w + 6), height: Math.ceil(cells.length / wide) * (h + 6), channels: 3, background: "#888" } })
    .composite(cells)
    .jpeg({ quality: 88 })
    .toFile(`${HOLD}/stills/${name}.jpg`);
  console.log(`${cells.length} stills in ${HOLD}/stills`);
} else {
  // Several pages each draw their own stretch of the film at the same time.
  const total = Math.round(seconds * RATE);
  const pages = Number(process.env.PAGES ?? 3);
  const parts = await Promise.all(
    Array.from({ length: pages }, async (_, n) => {
      const [from, to] = [Math.round((total * n) / pages), Math.round((total * (n + 1)) / pages)];
      const file = `${HOLD}/${name}-${n}.mp4`;
      const picture = await open();
      const enc: ChildProcess = spawn(
        FFMPEG,
        ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", `${RATE}`, "-i", "-", "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p"]
          .concat(["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-threads", "2", file]),
        { stdio: ["pipe", "inherit", "inherit"] },
      );
      for (let f = from; f < to; f++) {
        if (!enc.stdin!.write(await picture(f / RATE))) await once(enc.stdin!, "drain");
        if ((f - from) % 150 === 0) console.log(`part ${n}: ${f - from} of ${to - from}`);
      }
      enc.stdin!.end();
      const [code] = await once(enc, "close");
      if (code) throw new Error(`Part ${n} did not encode`);
      return file;
    }),
  );
  writeFileSync(`${HOLD}/${name}.txt`, parts.map((p) => `file '${p.split("/").at(-1)}'`).join("\n"));
  ffmpeg("-f", "concat", "-safe", "0", "-i", `${HOLD}/${name}.txt`, "-i", `${HOLD}/${name}.wav`, "-c:v", "copy", "-c:a", "pcm_s16le", "-shortest", `${HOLD}/${name}-master.mkv`);
  console.log(`${HOLD}/${name}-master.mkv, ${seconds} s. Now: npm run pack -- film`);
}
await browser.close();
