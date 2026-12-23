import type { Metadata } from "next";
import { PrintButton } from "@/components/PrintButton";
import css from "./card.module.css";

export const metadata: Metadata = {
  title: "Fridge card",
  description: "One page of rules in large type, made to be printed and kept by the phone.",
};

const RULES = [
  { do: "Ask who's asking.", why: "Get a name, an office and a reason. Write them down." },
  { do: "Hang up. Then call back.", why: "Use the number on your card, your bill or in your own phone book. Never one they give you." },
  { do: "Keep every code to yourself.", why: "A code sent to you is for you alone, whoever asks for it." },
  { do: "Tell someone before you pay.", why: "If a caller says keep it secret, that is the moment to talk to someone." },
  { do: "Ask family for the family word.", why: "A voice can be copied. A word you agreed at the kitchen table is much harder to get." },
];

export default function Card() {
  return (
    <div className={`wrap ${css.page}`}>
      <div className={`${css.about} no-print`}>
        <h1>A card for the fridge</h1>
        <p>Print it, fill in the numbers by hand and put it where the phone lives. Don&rsquo;t write the family word on it.</p>
        <PrintButton>Print the card</PrintButton>
      </div>
      <article className={css.card} aria-label="The card">
        <h2>When the phone rings</h2>
        <ul>
          {RULES.map((r) => (
            <li key={r.do}>
              <strong>{r.do}</strong>
              <span>{r.why}</span>
            </li>
          ))}
        </ul>
        <dl>
          <dt>My bank</dt>
          <dd />
          <dt>Someone I trust</dt>
          <dd />
          <dt>Report it in India</dt>
          <dd className={css.given}>1930 or cybercrime.gov.in</dd>
          <dt>Report it in the US</dt>
          <dd className={css.given}>reportfraud.ftc.gov</dd>
        </dl>
      </article>
    </div>
  );
}
