export interface FilmLine {
  /** Seconds from the start of the scene. */
  at: number;
  who: "teller" | "office" | "agent" | "child";
  text: string;
}

export interface FilmScene {
  id: string;
  /** What is on screen, for the written version of the film. */
  shows: string;
  seconds: number;
  lines: FilmLine[];
}

/** The film's script. The recorder, the renderer, the captions and the transcript all read it. */
export const FILM: readonly FilmScene[] = [
  {
    id: "ring",
    shows: "A green front door at night. A phone cord runs under it, and the phone is ringing.",
    seconds: 9,
    lines: [
      { at: 2.6, who: "teller", text: "A phone call is someone at your door." },
      { at: 5.8, who: "teller", text: "You can't see who it is." },
    ],
  },
  {
    id: "push",
    shows: "The door is pushed open a little further with each sentence.",
    seconds: 14,
    lines: [
      { at: 0.4, who: "office", text: "This is the electricity office. Your power will be cut off tonight." },
      { at: 5.4, who: "office", text: "Don't hang up. Pay ten rupees, and I can stop it." },
      { at: 10, who: "office", text: "Just read me the code we sent you." },
    ],
  },
  {
    id: "bell",
    shows: "A brass desk bell is struck. The door stops moving.",
    seconds: 10,
    lines: [
      { at: 1.2, who: "agent", text: "Before we go on, who's asking? What number is printed on the bill?" },
      { at: 6.6, who: "office", text: "There's no time for that." },
    ],
  },
  {
    id: "chain",
    shows: "Another night. The door opens and a brass chain pulls tight.",
    seconds: 14,
    lines: [
      { at: 0.6, who: "child", text: "Mum, it's me. I've had an accident. I need money now." },
      { at: 5.8, who: "agent", text: "What's the family word?" },
      { at: 8.6, who: "child", text: "I can't remember. Please, just help me." },
    ],
  },
  {
    id: "shut",
    shows: "The door closes and the light under it goes steady.",
    seconds: 13,
    lines: [
      { at: 0.8, who: "teller", text: "Hang up. Call back on a number you already have." },
      { at: 5, who: "teller", text: "If it was real, they'll still be there." },
      { at: 8.6, who: "teller", text: "Next time, let them answer first. Who's asking?" },
    ],
  },
];

export const FILM_SECONDS = FILM.reduce((sum, s) => sum + s.seconds, 0);
