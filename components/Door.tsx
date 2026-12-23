import type { Outcome } from "@/core/types";
import css from "./Door.module.css";

/** Open: nothing odd yet. On the chain: slow down. Shut: hang up. The words beside it always say the same. */
export function Door({ outcome, size = "1rem" }: { outcome: Outcome; size?: string }) {
  return (
    <div className={css.frame} data-outcome={outcome} style={{ fontSize: size }} aria-hidden="true">
      <div className={css.leaf}>
        <i className={css.panel} />
        <i className={css.panel} />
        <i className={css.panel} />
        <i className={css.panel} />
        <i className={css.eye} />
        <i className={css.slot} />
        <i className={css.knob} />
      </div>
      <svg className={css.chain} viewBox="0 0 60 16">
        <path d="M2 3 Q 30 20 58 5" />
        <circle cx="2.5" cy="3" r="2.5" />
        <circle cx="57.5" cy="5" r="2.5" />
      </svg>
    </div>
  );
}
