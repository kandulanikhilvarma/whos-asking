import { FRAME, RATE } from "./segment.ts";

/** Opens the microphone and hands over 32 ms frames at 16 kHz. Nothing is stored. */
export async function openMic(onFrame: (frame: Float32Array) => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const ctx = new AudioContext();
  const close = () => {
    for (const track of stream.getTracks()) track.stop();
    void ctx.close();
  };
  try {
    await ctx.audioWorklet.addModule("/capture.js");
    const capture = new AudioWorkletNode(ctx, "capture", { numberOfInputs: 1, numberOfOutputs: 1 });
    capture.port.onmessage = (e: MessageEvent<Float32Array>) => onFrame(e.data);
    // The node plays silence. It is connected so that browsers keep running it.
    ctx.createMediaStreamSource(stream).connect(capture).connect(ctx.destination);
    await ctx.resume();
    return close;
  } catch (error) {
    close();
    throw error;
  }
}

export const LONGEST_FILE = 15 * 60;

export async function readFile(file: Blob): Promise<Float32Array> {
  const ctx = new AudioContext();
  try {
    const sound = await ctx.decodeAudioData(await file.arrayBuffer());
    const length = Math.min(sound.duration, LONGEST_FILE);
    const mono = new OfflineAudioContext(1, Math.max(1, Math.ceil(length * RATE)), RATE);
    const source = mono.createBufferSource();
    source.buffer = sound;
    source.connect(mono.destination);
    source.start();
    return (await mono.startRendering()).getChannelData(0);
  } finally {
    void ctx.close();
  }
}

export function* framesOf(audio: Float32Array): Generator<Float32Array> {
  for (let i = 0; i < audio.length; i += FRAME) {
    const frame = new Float32Array(FRAME);
    frame.set(audio.subarray(i, i + FRAME));
    yield frame;
  }
}

/** Two short taps of a desk bell. */
export function ring() {
  const ctx = new AudioContext();
  for (const [i, at] of [0, 0.22].entries())
    for (const [pitch, loud] of [[2093, 0.16], [5274, 0.05]] as const) {
      const tone = new OscillatorNode(ctx, { frequency: pitch });
      const fade = new GainNode(ctx, { gain: 0 });
      fade.gain.setValueAtTime(loud, ctx.currentTime + at);
      fade.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + (i ? 1.1 : 0.4));
      tone.connect(fade).connect(ctx.destination);
      tone.start(ctx.currentTime + at);
      tone.stop(ctx.currentTime + at + 1.2);
    }
  setTimeout(() => void ctx.close(), 1800);
}
