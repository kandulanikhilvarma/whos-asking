import type { AgentId, Region, Who } from "../core/types.ts";

export interface About {
  id: AgentId;
  /** Name of its picture and clip in public/art. */
  shot: string;
  alt: string;
  stands: string;
  /** One line to say to it. The reply on the page comes from the real agent. */
  try: { region: Region; who: Who; text: string; button: string };
  when: string;
  steps: readonly string[];
  why: string;
  sources: readonly string[];
}

export const ORDER: readonly AgentId[] = ["screener", "listener", "interrupter", "verifier", "decoy", "sparring"];

export const ABOUT: Record<AgentId, About> = {
  screener: {
    id: "screener",
    shot: "peephole",
    alt: "A brass peephole on a green door. Its cover swings aside and light comes through.",
    stands: "Before you",
    try: { region: "IN", who: "caller", text: "I'm calling from the courier office.", button: "Say it to the Screener" },
    when: "An unknown number is ringing and you would rather not pick up yourself.",
    steps: [
      "It says an assistant is answering, then asks who is calling.",
      "It asks what the call is about, and how you can call back.",
      "If the caller asks who is home, it refuses and repeats its question.",
      "It ends the call and gives you one line: who, why, and the number they left. It tells you none of that was checked.",
    ],
    why: "Scam calls work by rushing the person who picks up. Someone who can't be rushed, and has nothing to give away, takes that first minute instead of you.",
    sources: ["2612.01196", "cloaked"],
  },
  listener: {
    id: "listener",
    shot: "glass",
    alt: "A drinking glass held against a green door, with rings spreading through the paint.",
    stands: "Beside you, silent",
    try: { region: "US", who: "caller", text: "Don't tell your family about this call.", button: "Let the Listener hear it" },
    when: "You are already talking to someone and want a second pair of ears.",
    steps: [
      "You put the call on speaker near this device. Speech is turned into text here, on the device.",
      "Each sentence is checked for twelve known tactics, such as asking for a code or asking you to keep quiet.",
      "When it hears one, it shows the exact words, one sentence of reason, and one thing to do next.",
      "The caller never hears it.",
    ],
    why: "In a study with 30 people, hints that explained themselves helped more than alerts set off by keywords. So the Listener always shows the words behind a warning.",
    sources: ["2604.23973", "2502.03964", "2609.07151"],
  },
  interrupter: {
    id: "interrupter",
    shot: "bell",
    alt: "A brass desk bell on a wooden shelf, being struck.",
    stands: "In the call",
    try: { region: "US", who: "caller", text: "Read me the six digit code we just sent you.", button: "Say it near the Interrupter" },
    when: "You find it hard to stop a confident caller, or you are setting this up for someone who does.",
    steps: [
      "It listens the way the Listener does.",
      "When the caller asks for a code, money, or your screen, it speaks out loud.",
      "It asks one question the caller can be checked on, such as the number printed on the bill.",
      "It speaks twice at most, and it never accuses anyone.",
    ],
    why: "A warning on a screen is easy to miss while someone is talking at you. A voice in the room gives you a reason to stop, and an honest caller can simply answer it.",
    sources: ["2502.03964", "2412.04014"],
  },
  verifier: {
    id: "verifier",
    shot: "chain",
    alt: "A brass chain pulling tight as a green door opens a few inches.",
    stands: "Between you and “family”",
    try: { region: "US", who: "caller", text: "Grandma, it's me. I lost my phone and I need help.", button: "Say it to the Verifier" },
    when: "Someone says they are your child, parent or friend, and they need help right now.",
    steps: [
      "You choose a family word once. It is stored on this device in scrambled form, so nobody can read it back, including you.",
      "The Verifier asks the caller for the word and gives no hints.",
      "Right or wrong, it finishes the same way: you call back on a number you saved earlier.",
      "A familiar voice counts for nothing.",
    ],
    why: "In a test with 22 people, listeners told real voices from machine-made ones 37.5% of the time, which is worse than guessing. A shared word asks for something a copied voice doesn't have.",
    sources: ["2602.20061", "2607.09970", "2402.18085"],
  },
  decoy: {
    id: "decoy",
    shot: "false-door",
    alt: "A green door swings open on a solid brick wall.",
    stands: "Instead of you",
    try: { region: "IN", who: "caller", text: "Open your banking app and transfer the money now.", button: "Say it to the Decoy" },
    when: "You know the call is a scam and would like it to waste the caller's time instead of yours.",
    steps: [
      "It answers slowly, asks for things twice, and wonders about the garden fence.",
      "It writes down what the caller asked for, so you have a record to report.",
      "If the caller asks whether it is a machine, it says yes.",
      "It stops by itself after a set number of replies.",
    ],
    why: "Time a caller spends with the Decoy is time not spent on a person. It never uses your details, never threatens, and can't place a call.",
    sources: ["2509.08493", "2610.26781", "apate"],
  },
  sparring: {
    id: "sparring",
    shot: "lock",
    alt: "A clear practice lock. A brass pick lifts its pins one by one and the barrel turns.",
    stands: "Before any call",
    try: { region: "US", who: "user", text: "I'll call the bank myself.", button: "Answer the Sparring partner" },
    when: "Nothing is wrong today and you have two minutes.",
    steps: [
      "It tells you this is practice before it starts.",
      "It plays a mild version of a scam caller, one line at a time.",
      "You answer however you like.",
      "At the end it shows where you held firm and where you gave ground.",
    ],
    why: "Practice helps. A trial with 3,000 people in India tested a game about spotting scams and measured them again 21 days later.",
    sources: ["2503.12341", "2601.06774", "scheibe-2014"],
  },
};
