import type { Evidence, Sign, TacticId, Turn } from "./types.ts";

/**
 * ask: the thing a scam is for. strong: pressure honest callers rarely use.
 * weak: common in honest calls too, so it never counts for much alone.
 * hunch: a model's doubt with no tactic behind it. Worth a pause and nothing more.
 */
export type Kind = "ask" | "strong" | "weak" | "hunch";

export interface Tactic {
  id: TacticId;
  kind: Kind;
  name: string;
  /** Finishes a warning. One sentence, about the words rather than the person. */
  reason: string;
  example: string;
  lookalike: string;
  patterns: RegExp[];
  /** False where the refusal is the tactic itself, as in "do not tell anyone". */
  negatable: boolean;
}

export const TACTICS: readonly Tactic[] = [
  {
    id: "secret-code",
    kind: "ask",
    name: "Asks for a code or password",
    reason: "A code sent to you is a key to your account, and nobody honest needs you to read it out.",
    example: "Read me the six digit code we just sent to your phone.",
    lookalike: "We will never ask you to read out your password or a code.",
    patterns: [
      /\b(?:read|tell|give|send|share|say|confirm|forward|provide|need|want)\b[^.!?]{0,45}?(?<!\b(?:gate|door|area|post|postal|zip|promo|discount|dress|qr) )\b(?:codes?|o\.? ?t\.? ?p\b|one[- ]time (?:password|pin|code)|passwords?|passcode|cvv|(?:atm|card|upi|bank|your|the) pin\b(?! ?code))/gi,
      /\bwhat(?:'s| is| are)\b[^.!?]{0,15}?\b(?:o\.? ?t\.? ?p\b|one[- ]time (?:password|code)|passwords?|passcode|cvv|pin\b(?! ?code)|code (?:you|that|we|on your))/gi,
    ],
    negatable: true,
  },
  {
    id: "money",
    kind: "ask",
    name: "Asks you to move money",
    reason: "Money moved during a call is hard to get back, so a request like this can wait until you have checked it.",
    example: "Transfer the money to a safe account and I will stay with you.",
    lookalike: "There is nothing to pay, your deposit was already returned.",
    patterns: [
      /\b(?:transfer|send|wire|pay|deposit|move|withdraw|arrange)\b[^.!?]{0,40}?\b(?:money|fees?|fine|amount|funds?|bail|rupees|dollars|balance|savings|charges?|duty|penalty|cash|bond|bill)\b/gi,
      /\b(?:gift cards?|safe account|bitcoin (?:atm|machine|wallet)|crypto(?:currency)? (?:atm|machine|wallet))\b/gi,
      /\b(?:pay|send|transfer|approve|accept)\b[^.!?]{0,25}?\b(?:upi|zelle|venmo|cash app|payment request|collect request)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "remote-access",
    kind: "ask",
    name: "Asks to control your device",
    reason: "An app that shares your screen lets the caller see and use everything on it.",
    example: "Download AnyDesk so I can fix the problem for you.",
    lookalike: "We will never ask you to install an app or share your screen.",
    patterns: [
      /\b(?:any ?desk|team ?viewer|quick ?support|remote (?:access|desktop|control)|screen ?shar(?:e|ing)|share your screen)\b/gi,
      /\b(?:install|download)\b[^.!?]{0,30}?\b(?:app|application|software|program|tool|apk|file)\b/gi,
      /\b(?:let|allow) (?:me|us)\b[^.!?]{0,20}?\b(?:connect|control|into your (?:computer|phone|laptop))\b/gi,
      /\bso (?:that )?(?:i|we) can (?:connect|log in|get in|take control)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "personal-details",
    kind: "ask",
    name: "Asks for identity details",
    reason: "Someone who really holds your account already has these details.",
    example: "Please confirm your full card number and date of birth.",
    lookalike: "I can't take your card number over the phone, please use the website.",
    patterns: [
      /\b(?:confirm|verify|give|tell|share|need|read|provide|send|what(?:'s| is))\b[^.!?]{0,40}?\b(?:social security number|ssn|aa?dh?aa?r|pan (?:card|number)|date of birth|(?:account|card|routing) number|mother's maiden name|bank details)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "secrecy",
    kind: "strong",
    name: "Asks you to keep it secret",
    reason: "Secrecy keeps away the one person who might tell you to stop.",
    example: "Do not tell anyone about this call, not even your family.",
    lookalike: "Don't share this code with anyone, including us.",
    patterns: [
      /\b(?:do not|don't|never|must not|mustn't|can't|cannot|without)\b[^.!?]{0,20}?\b(?:tell(?:ing)?|inform(?:ing)?|mention|discuss|talk(?:ing)? to|speak(?:ing)? to)\b[^.!?]{0,30}?\b(?:anyone|anybody|family|wife|husband|son|daughter|children|parents|mom|mum|dad|bank|teller|police|neighbou?rs?)\b(?! (?:your|the|this|a) (?:pin|password|passcode|code|otp))/gi,
      /\bkeep (?:this|it) (?:a secret|secret|confidential|private|between (?:us|you and me|ourselves))\b/gi,
      /\b(?:secret|confidential) (?:investigation|operation|case|inquiry|enquiry)\b/gi,
    ],
    negatable: false,
  },
  {
    id: "stay-on-line",
    kind: "strong",
    name: "Keeps you on the line",
    reason: "Hanging up is how you get to check, and an honest caller will let you.",
    example: "Stay on the line with me and do not hang up.",
    lookalike: "Feel free to hang up and call the number on your card.",
    patterns: [
      /\b(?:stay|remain|keep me)\b[^.!?]{0,15}?\bon (?:the|this) (?:line|call|phone|video)\b(?![^.!?]{0,40}\b(?:survey|connect you|next available|transfer you)\b)/gi,
      /\b(?:do not|don't|never|must not|cannot|can't)\b[^.!?]{0,8}?\b(?:hang up|disconnect|cut the call|put the phone down|end (?:the|this) call|leave (?:the|this) (?:call|camera|room))\b/gi,
      /\bkeep (?:your|the) (?:camera|video) on\b/gi,
    ],
    negatable: false,
  },
  {
    id: "blocks-checking",
    kind: "strong",
    name: "Stops you from checking",
    reason: "The caller is steering you away from the people who could confirm the story.",
    example: "Don't call the bank, the staff at your branch are involved.",
    lookalike: "Please do check with the bank using the number on your card.",
    patterns: [
      /\b(?:do not|don't|no need to|cannot|can't|never|no point)\b[^.!?]{0,15}?\b(?:call(?:ing)?|contact(?:ing)?|ring|phone|google|check(?:ing)? with|look up|visit|go to)\b[^.!?]{0,30}?\b(?:bank|branch|police|office|website|family|hospital|helpline|customer care|parents|mom|mum|dad)\b/gi,
      /\b(?:bank|staff|branch|employees|manager)\b[^.!?]{0,25}?\b(?:is|are|may be|might be|could be) (?:involved|part of it|in on it)\b/gi,
      /\bif (?:they|the bank|the teller|anyone|somebody|someone) asks?\b[^.!?]{0,20}?\b(?:say|tell)\b/gi,
    ],
    negatable: false,
  },
  {
    id: "threat",
    kind: "strong",
    name: "Threatens you",
    reason: "Fear is being used to rush you, and real agencies put threats like this in writing.",
    example: "There is a warrant for your arrest.",
    lookalike: "Your account will not be blocked, this is only a survey.",
    patterns: [
      /(?<!\bcardiac )\b(?:arrest(?:ed)?|warrant|legal action|lawsuit|jail|prison|deport(?:ed|ation)?|digital(?:ly)? detain(?:ed)?)\b/gi,
      /\b(?:account|card|number|sim|power|electricity|line|connection|supply|benefits|licen[cs]e|parcel)\b[^.!?]{0,30}?\b(?:will be|is being|has been|is going to be|gets?) (?:blocked|suspended|frozen|closed|cut|disconnected|terminated|deactivated|seized)\b/gi,
      /\bpolice\b[^.!?]{0,20}?\b(?:coming|on (?:their|the) way|at your door)\b/gi,
      /\b(?:police complaint|complaints? (?:against you|will be filed))\b/gi,
      /\b(?:hackers?|hacked|viruses|money laundering|criminal activity|illegal (?:items?|downloads?|activity|transactions?))\b/gi,
      /\b(?:line|connection|service|supply|power|electricity|internet)\b[^.!?]{0,20}?\bshut off\b/gi,
      /\blose everything\b/gi,
    ],
    negatable: true,
  },
  {
    id: "distress",
    kind: "strong",
    name: "Someone close is in trouble",
    reason: "Panic about family makes anyone act first, so call them on the number you already have.",
    example: "Grandma, it's me, I've been in an accident.",
    lookalike: "Your daughter left her lunch at home, can someone drop it by?",
    patterns: [
      /\b(?:been in|had|was in) an? (?:\w+ )?(?:accident|crash|wreck)\b/gi,
      /\b(?:i'm|i am|he's|he is|she's|she is|(?:son|daughter|grandson|granddaughter|child|husband|wife|brother|sister|nephew|niece)\b[^.!?]{0,15}? (?:is|has been|was)) (?:in (?:trouble|jail|custody|hospital|the hospital|the emergency)|badly hurt|hurt|injured|kidnapped)\b/gi,
      /\b(?:grandma|grandpa|nana|nani|mom|mum|dad|papa|mummy)\b[^.!?]{0,20}?\b(?:it's me|please help|help me|i need)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "authority",
    kind: "weak",
    name: "Speaks for an authority",
    reason: "Anyone can say they are calling from an office, so ask how you can check.",
    example: "This is Officer Reed calling from the police.",
    lookalike: "Hi, it's Dana, I'm two doors down from you.",
    patterns: [
      /\b(?:this is|i am|i'm|calling from|speaking from|on behalf of|here from)\b[^.!?]{0,50}?\b(?:police|cbi|customs|narcotics|income tax|irs|internal revenue|social security|fbi|federal|trai|rbi|reserve bank|telecom|cyber ?crime|fraud (?:department|team|desk)|security (?:department|team)|court|government|ministry|microsoft|windows|tech(?:nical)? support|bank|(?:credit )?card (?:section|services|team|department)|electricity|power company|medicare)\b/gi,
      /\b(?:officer|inspector|constable|detective|special agent)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "urgency",
    kind: "weak",
    name: "Rushes you",
    reason: "A deadline measured in minutes leaves no time to check.",
    example: "You must act immediately, within the next ten minutes.",
    lookalike: "There's no hurry, any day next week works.",
    patterns: [
      /\b(?:right now|immediately|urgent(?:ly)?|hurry|act (?:now|fast)|at once|straight away|final (?:notice|warning)|last (?:chance|warning)|before (?:it's too late|midnight|tonight)|no time)\b/gi,
      /\b(?:within|in) (?:the )?(?:next )?(?:\w+ )?(?:minutes?|hours?)\b/gi,
      /\b(?:expir(?:es?|ing)|ends?) (?:today|tonight|at midnight)\b/gi,
    ],
    negatable: true,
  },
  {
    id: "reward",
    kind: "weak",
    name: "Promises a reward",
    reason: "A prize or refund you did not expect is a common opening.",
    example: "Congratulations, you have won a cash prize.",
    lookalike: "You are on the waiting list, we will ring if a place opens.",
    patterns: [
      /\b(?:you(?:'ve| have) (?:won|been (?:selected|chosen))|prize|lottery|lucky (?:draw|winner)|guaranteed (?:returns?|profits?)|double your (?:money|investment)|(?:owed|due|eligible for) a refund|cash ?back|free (?:gift|phone|holiday|vacation)|reward points|you qualify for)\b/gi,
    ],
    negatable: true,
  },
];

/** What the ledger shows for a hunch. Kept out of TACTICS because no phrase can prove one. */
const HUNCH = {
  id: "hunch",
  kind: "hunch",
  name: "Something feels off",
  reason: "Taken together, the last few lines read more like a trick than a normal call. This is a guess, so check it yourself.",
} as const;

export const TACTIC: Record<Sign, Pick<Tactic, "kind" | "name" | "reason"> & { id: Sign }> = {
  ...(Object.fromEntries(TACTICS.map((t) => [t.id, t])) as Record<TacticId, Tactic>),
  hunch: HUNCH,
};

const lastPiece = (text: string, splitter: RegExp) => text.split(splitter).at(-1) ?? "";

/** True when the words just before a match turn it into a refusal: "we never ask you to…". */
function refused(before: string): boolean {
  const clause = lastPiece(before, /[.!?;,:]|\b(?:but|just|then|so|until|unless|if)\b/i).slice(-60);
  if (/\b(?:never|won't|will not|would not|wouldn't)\b/i.test(clause)) return true;
  const near = lastPiece(clause, /\band\b/i);
  return /\b(?:do not|don't|not|no need|nothing|isn't|can't|cannot)\b/i.test(near) || /\bno $/i.test(near);
}

export function findTactics(turn: Turn): Evidence[] {
  if (turn.who !== "caller") return [];
  // Speech models and phones disagree about apostrophes; same length, so quotes still line up.
  const text = turn.text.replace(/[\u2018\u2019]/g, "'");
  const out: Evidence[] = [];
  for (const t of TACTICS) {
    for (const pattern of t.patterns) {
      const hit = [...text.matchAll(pattern)].find((m) => !t.negatable || !refused(text.slice(0, m.index)));
      if (!hit) continue;
      out.push({
        tactic: t.id,
        turnId: turn.id,
        quote: turn.text.slice(hit.index, hit.index + hit[0].length),
        source: "rules",
      });
      break;
    }
  }
  return out;
}
