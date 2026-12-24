/** One line of the film, and when it starts, counted from the start of its scene. */
export interface FilmLine {
  at: number;
  who: "teller" | "office" | "agent" | "child";
  text: string;
}
export interface FilmScene {
  id: string;
  /** What is on screen, for the written version. */
  shows: string;
  /** A multiple of 0.75, one beat of the music. */
  seconds: number;
  lines: readonly FilmLine[];
}

/**
 * The film, as written. The recorder, the stage that draws it, the captions and the transcript on the page all read this.
 * The three lines in "call" and the question in "family" are word for word what the site's own calls say.
 */
export const FILM: readonly FilmScene[] = [
  { id: "ring", shows: "A black telephone rings on the floor of a hallway. Behind it, light shows down the edge of a green door. Words: Would you answer this?", seconds: 2.25, lines: [] },
  {
    id: "caller",
    shows: "Each thing the caller says pushes the door open a little more.",
    seconds: 7.5,
    lines: [
      { at: 0.1, who: "office", text: "This is the electricity office." },
      { at: 2.35, who: "office", text: "Your power goes off tonight." },
      { at: 4.6, who: "office", text: "Pay me now, and I can stop it." },
    ],
  },
  {
    id: "cost",
    shows: "$3.5 billion, reported lost to imposter scams in 2025. Source: US Federal Trade Commission.",
    seconds: 6,
    lines: [{ at: 0.2, who: "teller", text: "In 2025, people reported losing three and a half billion dollars to imposters." }],
  },
  {
    id: "meet",
    shows: "The door swings open on Who's Asking, the website, with a call on screen.",
    seconds: 4.5,
    lines: [{ at: 0.3, who: "teller", text: "Who's Asking listens with you, and shows you the trick." }],
  },
  {
    id: "call",
    shows: "The real screen, line by line. The caller's words are marked, each trick is named, and the picture of the door goes onto its chain.",
    seconds: 12,
    lines: [
      { at: 0.2, who: "office", text: "Your power will be disconnected tonight at nine thirty." },
      { at: 4, who: "office", text: "If you want to stop it, do it now. There is no time." },
      { at: 8.3, who: "office", text: "Then pay ten rupees so I can update your bill." },
    ],
  },
  { id: "bell", shows: "The music stops. A brass desk bell is struck.", seconds: 3, lines: [{ at: 0.7, who: "agent", text: "Before we go on, who's asking?" }] },
  {
    id: "shut",
    shows: "The door shuts, and the screen says: Hang up and call back.",
    seconds: 5.25,
    lines: [{ at: 0.9, who: "teller", text: "Hang up. Call back on a number you already have." }],
  },
  {
    id: "family",
    shows: "The door is pushed against its chain, and the chain holds.",
    seconds: 7.5,
    lines: [
      { at: 0.1, who: "child", text: "Mum, it's me. I've had an accident." },
      { at: 2.9, who: "agent", text: "Before we talk, what's our family word?" },
      { at: 5.8, who: "child", text: "I can't remember." },
    ],
  },
  {
    id: "six",
    shows: "The six agents, one after another: Screener, Listener, Interrupter, Verifier, Decoy, Sparring partner.",
    seconds: 4.5,
    lines: [{ at: 0.1, who: "teller", text: "Six agents. Each one does a different job." }],
  },
  {
    id: "proof",
    shows: "24 test calls as marks. 9 of 13 scams: warned before the dangerous request. 0 of 11 honest callers cut off, and 4 told to slow down. We wrote these calls ourselves, and we were aiming for 12.",
    seconds: 7.5,
    lines: [{ at: 0.2, who: "teller", text: "In our test it warned before the dangerous request on nine of thirteen scams, and cut off no honest callers." }],
  },
  {
    id: "close",
    shows: "The shut door, and the name Who's Asking. Try it free, no account. whos-asking-gamma.vercel.app",
    seconds: 5.25,
    lines: [
      { at: 0.2, who: "teller", text: "Next time, let them answer first." },
      { at: 2.6, who: "agent", text: "Who's asking?" },
    ],
  },
];

export const FILM_SECONDS = FILM.reduce((sum, scene) => sum + scene.seconds, 0);
