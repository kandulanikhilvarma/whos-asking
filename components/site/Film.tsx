import { FILM } from "@/content/film";
import css from "./site.module.css";

const WHO = { teller: "Narrator", office: "Caller", child: "Caller", agent: "Agent" } as const;

export function Film() {
  return (
    <div className={css.film}>
      <video controls preload="none" playsInline poster="/art/film.webp" width={960} height={540} aria-label="A one-minute film about the door">
        <source src="/art/film.webm" type="video/webm" />
        <source src="/art/film.mp4" type="video/mp4" />
        <track kind="captions" src="/art/film.vtt" srcLang="en" label="English" default />
      </video>
      <p className="small">Made in Blender. The voices are synthetic and the calls are acted.</p>
      <details>
        <summary>Read the film</summary>
        {FILM.map((scene) => (
          <div key={scene.id} className={css.scene}>
            <p>
              <em>{scene.shows}</em>
            </p>
            {scene.lines.map((l) => (
              <p key={l.at}>
                <b>{WHO[l.who]}:</b> {l.text}
              </p>
            ))}
          </div>
        ))}
      </details>
    </div>
  );
}
