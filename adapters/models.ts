import { HUNCH_MODEL } from "../core/hunch.ts";
import { MEANING_MODEL } from "../core/meaning.ts";

/** Pinned, so a change on the model host can't change what runs here. */
export const MODELS = {
  voice: { id: "onnx-community/silero-vad", revision: "e71cae966052b992a7eca6b17738916ce0eca4ec" },
  speech: { id: "onnx-community/moonshine-tiny-ONNX", revision: "a6da1241cd305dcd64eab1edbd615f2bb9aabb95" },
  sentences: { id: MEANING_MODEL, revision: "751bff37182d3f1213fa05d7196b954e230abad9" },
  judge: { id: HUNCH_MODEL, revision: "262ae02f29173eec1c250f90804dc7edc677dcff" },
} as const;

export type Part = "ear" | "sense" | "second";

/** Sizes are the files as downloaded, rounded to the nearest megabyte where they are shown. */
export const PARTS: Record<Part, { name: string; does: string; bytes: number }> = {
  ear: {
    name: "Speech reader",
    does: "Turns what it hears into text. The microphone and audio files need it.",
    bytes: 34.2e6,
  },
  sense: {
    name: "Meaning reader",
    does: "Notices a tactic when the caller avoids the usual phrases.",
    bytes: 23.7e6,
  },
  second: {
    name: "Second opinion",
    does: "Catches more scams, and doubts more honest callers too. It can only ever say slow down.",
    bytes: 95.9e6,
  },
};

export const megabytes = (bytes: number) => `${Math.round(bytes / 1e6)} MB`;
