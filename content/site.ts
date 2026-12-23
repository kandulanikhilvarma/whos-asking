import type { AgentId, Outcome, Region } from "../core/types.ts";

export const SITE = {
  name: "Who's Asking",
  url: "https://whos-asking-gamma.vercel.app",
  repo: "https://github.com/kandulanikhilvarma/whos-asking",
  line: "Six voice agents that stand between you and a scam call. They run in your browser, show the words that worried them, and never tell you a call is safe.",
} as const;

export const OUTCOME: Record<Outcome, { word: string; then: string }> = {
  "nothing-odd": { word: "Nothing odd yet", then: "That can change with the next sentence." },
  "slow-down": { word: "Slow down", then: "Don't agree to anything yet. Say you'll call back on a number you find yourself." },
  "hang-up": { word: "Hang up and call back", then: "Use a number you already have, or one printed on your card or bill." },
};

export const REGION: Record<Region, { name: string; report: { name: string; href: string }[] }> = {
  IN: {
    name: "India",
    report: [
      { name: "Call 1930, the cybercrime helpline", href: "tel:1930" },
      { name: "Report at cybercrime.gov.in", href: "https://cybercrime.gov.in" },
    ],
  },
  US: {
    name: "United States",
    report: [
      { name: "Report at reportfraud.ftc.gov", href: "https://reportfraud.ftc.gov" },
      { name: "Report at ic3.gov", href: "https://www.ic3.gov" },
    ],
  },
};

/** What the person at the microphone should do for each agent. */
export const ROLE: Record<AgentId, string> = {
  screener: "You play the caller. The Screener answers and asks who you are.",
  listener: "Put the real call on speaker near this device. The Listener stays quiet and warns you on screen.",
  interrupter: "Put the real call on speaker near this device. The Interrupter will speak out loud, so turn the volume up.",
  verifier: "You play the caller. The Verifier asks for the family word you saved in settings.",
  decoy: "You play the caller. The Decoy will waste your time.",
  sparring: "You play yourself. The Sparring partner plays a gentle version of a scam caller.",
};
