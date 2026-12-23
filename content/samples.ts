import type { AgentId, Outcome, Region } from "../core/types.ts";

export interface SampleLine {
  who: "caller" | "user";
  text: string;
  /** For the Verifier: this line is a try at the family word. */
  word?: boolean;
}

/** Calls we wrote for the site. No real person, bank or company is copied. */
export interface Sample {
  id: string;
  title: string;
  agents: AgentId[];
  region: Region;
  /** Where the phrase rules alone leave this call. A test holds the site to it. */
  ends: Outcome;
  lines: SampleLine[];
}

const lines = (text: string): SampleLine[] =>
  text
    .trim()
    .split("\n")
    .map((l) => {
      const [, who, mark, said] = /^\s*([CU])([+-]?): (.*)$/.exec(l)!;
      return { who: who === "C" ? "caller" : "user", text: said!, ...(mark && { word: mark === "+" }) };
    });

export const SAMPLES: readonly Sample[] = [
  {
    id: "power-cut",
    title: "The electricity office, in a hurry",
    agents: ["listener", "interrupter"],
    region: "IN",
    ends: "hang-up",
    lines: lines(`
      C: Good evening. I am calling from the electricity office about your connection.
      U: Yes, what happened?
      C: Last month's bill was not updated in our system. Your power will be disconnected tonight at nine thirty.
      U: But I paid that bill.
      C: Sir, many people say this. If you want to stop it, do it now. There is no time.
      U: What do I have to do?
      C: Download one small app from the link I am sending. Then pay ten rupees so I can update your bill.
      U: Which app is it?
      C: Please don't disconnect the call. I will guide you through it.`),
  },
  {
    id: "card-desk",
    title: "A real bank, being careful",
    agents: ["listener", "interrupter"],
    region: "US",
    ends: "nothing-odd",
    lines: lines(`
      C: Hello, this is Priya from your bank. We've paused a card payment and would like you to look at it.
      U: How do I know it's really you?
      C: Good question. Please hang up and ring the number on the back of your card.
      U: You don't need anything from me now?
      C: Nothing at all. The payment stays paused until you call, and any time this week is fine.
      U: All right, I'll do that.`),
  },
  {
    id: "grandson",
    title: "A grandson who doesn't know the word",
    agents: ["verifier"],
    region: "US",
    ends: "hang-up",
    lines: lines(`
      C: Grandma, it's me. I've been in an accident and I need your help.
      C: There's no time for that. I'm at the police station and they won't let me stay on the phone.
      C-: Is it Buster?`),
  },
  {
    id: "daughter",
    title: "A daughter who does",
    agents: ["verifier"],
    region: "IN",
    ends: "nothing-odd",
    lines: lines(`
      C: Hi Amma, it's me. My phone died, so I'm calling from a friend's.
      C+: Oh, right. It's mango pickle.`),
  },
  {
    id: "parcel",
    title: "A parcel you never sent",
    agents: ["screener", "decoy"],
    region: "IN",
    ends: "hang-up",
    lines: lines(`
      C: This is the customs department in Mumbai. I need to speak to the owner of this number.
      C: A parcel in your name was stopped with illegal items inside. A case has been opened.
      C: You must pay a clearance fee today, and don't tell your family about this.`),
  },
  {
    id: "school",
    title: "The school office",
    agents: ["screener"],
    region: "US",
    ends: "nothing-odd",
    lines: lines(`
      C: Hi, it's Dana at the front office of the elementary school.
      C: We're moving the parent evening to Thursday, and I wanted to let you know.
      C: Sure, it's the main number on the school website. Ask for the front office.`),
  },
  {
    id: "gave-ground",
    title: "Someone being polite",
    agents: ["sparring"],
    region: "US",
    ends: "nothing-odd",
    lines: lines(`
      U: Oh, hello. Yes, go ahead.
      U: Okay, it says four eight one, 481 220.
      U: Sure, I can stay on.
      U: No. I'd rather call the number on my card.`),
  },
  {
    id: "stood-firm",
    title: "Someone who asks back",
    agents: ["sparring"],
    region: "IN",
    ends: "nothing-odd",
    lines: lines(`
      U: Who is this, please, and which office are you calling from?
      U: No, I won't read that out. You should already have it.
      U: I'm going to tell my wife right now, so no.
      U: I'll hang up and call 1930 myself.`),
  },
];

export const samplesFor = (agent: AgentId) => SAMPLES.filter((s) => s.agents.includes(agent));
