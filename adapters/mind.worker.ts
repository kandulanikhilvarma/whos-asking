/// <reference lib="webworker" />
import {
  AutoModel,
  AutoModelForSequenceClassification,
  AutoTokenizer,
  Tensor,
  env,
  pipeline,
  type ProgressInfo,
} from "@huggingface/transformers";
import { HYPOTHESIS, hunch, premise, suspicion } from "../core/hunch.ts";
import { hints, units, type Hint } from "../core/meaning.ts";
import { again } from "./again.ts";
import { MODELS, type Part } from "./models.ts";
import { RATE, Segmenter } from "./segment.ts";
import { steady } from "./steady.ts";
import type { FromWorker, ToWorker } from "./mind.ts";

const port = self as unknown as DedicatedWorkerGlobalScope;
const tell = (message: FromWorker) => port.postMessage(message);

env.allowLocalModels = false;
env.useWasmCache = false;
const get = steady(fetch.bind(port));
env.fetch = get;
// Safari before 26 can't run the newer build of the runtime.
const old = /^((?!chrome|android).)*safari/i.test(navigator.userAgent) && !("gpu" in navigator);
const runtime = `${port.location.origin}/ort/ort-wasm-simd-threaded${old ? "" : ".asyncify"}`;
env.backends.onnx.wasm!.wasmPaths = { mjs: `${runtime}.mjs`, wasm: `${runtime}.wasm` };

/** The runtime remembers a failed start for good, so its file is fetched here, where trying again works. */
async function engine() {
  const wasm = env.backends.onnx.wasm!;
  if (wasm.wasmBinary) return;
  const reply = await get(`${runtime}.wasm`);
  if (!reply.ok) throw new Error(`The runtime answered ${reply.status}.`);
  wasm.wasmBinary = await reply.arrayBuffer();
}

const LOAD = {
  async ear(progress_callback: (p: ProgressInfo) => void) {
    const { voice, speech } = MODELS;
    const gate = await AutoModel.from_pretrained(voice.id, {
      revision: voice.revision,
      dtype: "fp32",
      device: "wasm",
      config: { model_type: "custom" } as never,
      progress_callback,
    });
    const read = await pipeline("automatic-speech-recognition", speech.id, { revision: speech.revision, dtype: "q8", device: "wasm", progress_callback });
    return { gate, read };
  },
  async sense(progress_callback: (p: ProgressInfo) => void) {
    const { id, revision } = MODELS.sentences;
    return pipeline("feature-extraction", id, { revision, dtype: "q8", device: "wasm", progress_callback });
  },
  async second(progress_callback: (p: ProgressInfo) => void) {
    const { id, revision } = MODELS.judge;
    const [tokens, net] = await Promise.all([
      AutoTokenizer.from_pretrained(id, { revision, progress_callback }),
      AutoModelForSequenceClassification.from_pretrained(id, { revision, dtype: "q8", device: "wasm", progress_callback }),
    ]);
    return { tokens, net };
  },
};
type Loaded = { [P in Part]?: Awaited<ReturnType<(typeof LOAD)[P]>> };
const ready: Loaded = {};

async function load(part: Part) {
  if (!ready[part]) {
    const files = new Map<string, number>();
    let last = 0;
    const progress = (p: ProgressInfo) => {
      if (p.status !== "progress") return;
      files.set(p.name + p.file, p.loaded);
      if (Date.now() - last < 120) return;
      last = Date.now();
      tell({ type: "progress", part, loaded: [...files.values()].reduce((a, b) => a + b, 0) });
    };
    (ready as Record<Part, unknown>)[part] = await again<unknown>(async () => {
      await engine();
      return LOAD[part](progress);
    });
  }
  tell({ type: "ready", part });
}

async function think(turns: Extract<ToWorker, { type: "think" }>["turns"]): Promise<Hint[]> {
  const text = turns.at(-1)?.text ?? "";
  const found: Hint[] = [];
  const parts = units(text);
  if (ready.sense && parts.length) {
    const out = await ready.sense(parts, { pooling: "mean", normalize: true });
    found.push(...hints(parts, out.tolist() as number[][]));
  }
  if (ready.second) {
    const { tokens, net } = ready.second;
    const { logits } = await net(tokens([premise(turns)], { text_pair: [HYPOTHESIS], truncation: true }));
    found.push(...hunch(text, suspicion((logits.tolist() as number[][])[0]!)));
  }
  return found;
}

let cutter = new Segmenter();
let memory = new Tensor("float32", new Float32Array(2 * 128), [2, 1, 128]);
let frames = 0;
let wasSpeaking = false;

function rewind() {
  cutter = new Segmenter();
  memory = new Tensor("float32", new Float32Array(2 * 128), [2, 1, 128]);
  frames = 0;
  wasSpeaking = false;
}

async function transcribe(audio: Float32Array) {
  if (!ready.ear) return;
  // The model writes at most six pieces per whole second, so a short clip needs room.
  const padded = new Float32Array(audio.length + RATE);
  padded.set(audio);
  const { text } = (await ready.ear.read(padded)) as { text: string };
  if (/\p{L}/u.test(text)) tell({ type: "heard", text: text.trim() });
}

async function hearFrame(frame: Float32Array) {
  if (!ready.ear) return;
  const out = await ready.ear.gate({
    input: new Tensor("float32", frame, [1, frame.length]),
    sr: new Tensor("int64", [BigInt(RATE)], []),
    state: memory,
  });
  memory = out.stateN;
  const said = cutter.push(frame, (out.output.data as Float32Array)[0]!);
  if (cutter.speaking !== wasSpeaking) tell({ type: "speaking", on: (wasSpeaking = cutter.speaking) });
  if (++frames % 32 === 0) tell({ type: "at", seconds: (frames * frame.length) / RATE });
  if (said) await transcribe(said);
}

// One job at a time, in the order they were asked for.
let line = Promise.resolve();
port.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  line = line.then(async () => {
    try {
      if (data.type === "load") await load(data.part);
      else if (data.type === "frame") await hearFrame(data.audio);
      else if (data.type === "rewind") rewind();
      else if (data.type === "flush") {
        const rest = cutter.flush();
        if (rest) await transcribe(rest);
        tell({ type: "flushed" });
      } else tell({ type: "thought", id: data.id, hints: await think(data.turns) });
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      if (data.type === "load") tell({ type: "failed", part: data.part, why });
      else if (data.type === "think") tell({ type: "thought", id: data.id, hints: [] });
      else tell({ type: "trouble", why });
    }
  });
};
