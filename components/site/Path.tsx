import css from "./site.module.css";

const PARTS = [
  {
    name: "Line",
    does: "Where the sound comes from",
    more: "Your microphone, a sample call, an audio file, or text you paste. A phone number is the fifth: written and tested, and switched off until someone supplies a Twilio account.",
  },
  {
    name: "Ear",
    does: "Turns speech into text",
    more: "A small open speech model runs in a worker inside your browser. It waits for a pause, then writes down what was said. The sound itself is thrown away.",
  },
  {
    name: "Ledger",
    does: "Writes down each tactic, with the words",
    more: "Rules look for twelve tactics. A second, smaller model reads for meaning and can add to the list. An entry counts only if its quote is really in what the caller said. Nothing can remove an entry or lower the outcome.",
  },
  {
    name: "Agent",
    does: "Decides what to do about it",
    more: "One of the six. Each is a plain function: the call so far goes in, actions come out. That is why the same agent runs here, in our tests, in the lineup and on the phone route.",
  },
  {
    name: "Voice",
    does: "Says it, or shows it",
    more: "Sample calls use recordings. Otherwise your browser's own voice speaks. If you add a key, a live voice takes over. Captions are always on.",
  },
];

/** A caller's words, followed through the system. The order is the order things happen in. */
export function Path() {
  return (
    <ol className={css.path}>
      {PARTS.map((p) => (
        <li key={p.name}>
          <details>
            <summary>
              <b>{p.name}</b>
              <span>{p.does}</span>
            </summary>
            <p>{p.more}</p>
          </details>
        </li>
      ))}
    </ol>
  );
}
