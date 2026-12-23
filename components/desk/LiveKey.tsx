"use client";

import { useState, useSyncExternalStore } from "react";
import { live, PRICE } from "@/adapters/live";
import css from "./desk.module.css";

/** Roughly what an agent says in a minute of steady talking. */
const CHARACTERS_A_MINUTE = 900;
const cents = (PRICE.character * CHARACTERS_A_MINUTE * 100).toFixed(1);

/** Lets a visitor bring their own key for live voices and a sharper reader. Nothing here is saved. */
export function LiveKey() {
  const { on, trouble, spent } = useSyncExternalStore(live.subscribe, live.get, live.fresh);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className={css.more} open={on || undefined}>
      <summary>Live voices with your own key</summary>
      <p className="small">
        Everything here is free without a key. With a Vercel AI Gateway key, agents speak new lines in a natural voice, a larger model also looks for pressure, and the Decoy makes up its own replies.
      </p>
      <p className="small">
        It costs you about {cents} US cents for each minute an agent talks, plus a small amount for reading each line. The words of the call then go to Vercel and to the companies that run the models. The
        key stays in this tab and is gone when you reload. Spoken lines pass through our server, which keeps nothing.
      </p>
      {on ? (
        <div className="row">
          <p role="status">
            Your key is on. About <span className="figures">${spent.toFixed(4)}</span> used so far.
          </p>
          <button type="button" className="button" onClick={() => live.drop()}>
            Forget the key
          </button>
        </div>
      ) : (
        <form
          className={css.typed}
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            if (await live.use(key)) setKey("");
            setBusy(false);
          }}
        >
          <label htmlFor="key" className="unseen">
            AI Gateway key
          </label>
          <input id="key" className="field" type="password" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste your key" />
          <button className="button" disabled={busy || !key.trim()}>
            {busy ? "Checking" : "Use this key"}
          </button>
        </form>
      )}
      {trouble && (
        <p role="alert" className={css.trouble}>
          {trouble}
        </p>
      )}
    </details>
  );
}
