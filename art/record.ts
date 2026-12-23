/**
 * Records the sample calls and the film with Kokoro, an open speech model. Run with: npm run record
 * Lines already on disk are kept, so changing one sentence re-records one sentence.
 * Needs ffmpeg, from PATH or the FFMPEG variable.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";
import { Session } from "../adapters/session.ts";
import { FILM } from "../content/film.ts";
import { SAMPLES } from "../content/samples.ts";

type VoiceName = NonNullable<NonNullable<Parameters<KokoroTTS["generate"]>[1]>["voice"]>;

const AGENT: VoiceName = "bf_emma";
const CALLER: Record<string, VoiceName> = {
  "power-cut": "am_michael",
  "card-desk": "af_sarah",
  grandson: "am_puck",
  daughter: "af_bella",
  parcel: "bm_george",
  school: "af_nicole",
};
const USER: VoiceName = "bf_isabella";
const FILM_VOICE: Record<string, VoiceName> = { teller: AGENT, agent: AGENT, office: "am_michael", child: "am_puck" };

const jobs = new Map<string, { text: string; voice: VoiceName }>();
/** Returns the file the line belongs in. */
function add(text: string, voice: VoiceName, film = false): string {
  const name = createHash("sha1").update(`${voice}|${text}`).digest("hex").slice(0, 10);
  const file = film ? `art/out/film/${name}.wav` : `public/calls/${name}.mp3`;
  jobs.set(file, { text, voice });
  return file;
}

const spoken: Record<string, string> = {};
for (const sample of SAMPLES)
  for (const agent of sample.agents) {
    const session = new Session({
      agent,
      region: sample.region,
      clock: () => 0,
      voice: {
        async speak(text, who) {
          const voice = who === "agent" ? AGENT : who === "user" ? USER : CALLER[sample.id]!;
          spoken[text] = add(text, voice).replace("public", "");
        },
        stop() {},
      },
    });
    void session.start();
    for (const line of sample.lines) void session.take({ ...line, aloud: true });
    await session.settled();
  }

const film: Record<string, string> = {};
for (const scene of FILM) for (const line of scene.lines) film[line.text] = add(line.text, FILM_VOICE[line.who]!, true);

for (const folder of ["public/calls", "art/out/film"]) mkdirSync(folder, { recursive: true });
const missing = [...jobs].filter(([file]) => !existsSync(file));
console.log(`${jobs.size} lines, ${missing.length} to record`);

if (missing.length) {
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  for (const [i, [file, { text, voice }]] of missing.entries()) {
    const sound = await tts.generate(text, { voice, speed: 1.05 });
    const tidy = "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-18:TP=-2,apad=pad_dur=0.25";
    const format = file.endsWith(".mp3") ? ["-b:a", "40k"] : [];
    const made = spawnSync(process.env.FFMPEG ?? "ffmpeg", ["-y", "-i", "pipe:0", "-af", tidy, "-ar", "24000", "-ac", "1", ...format, file], {
      input: Buffer.from(sound.toWav()),
    });
    if (made.status !== 0) throw new Error(made.stderr?.toString() || String(made.error));
    console.log(`${i + 1}/${missing.length} ${voice} ${text}`);
  }
}
writeFileSync("content/clips.json", `${JSON.stringify(spoken, null, 2)}\n`);
writeFileSync("art/out/film/lines.json", `${JSON.stringify({ scenes: FILM, files: film }, null, 2)}\n`);
