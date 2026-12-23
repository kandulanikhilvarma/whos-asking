import { HELD, MARK, MARKS, NAME, type Mark } from "@/content/scores";
import css from "./site.module.css";

const SHAPE: Record<Mark, React.ReactNode> = {
  early: <rect x="2" y="2" width="16" height="16" rx="2" />,
  late: (
    <>
      <rect x="3" y="3" width="14" height="14" rx="1.5" className={css.hollow} />
      <path d="M3 10h14v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5z" />
    </>
  ),
  missed: <path d="M4 4l12 12M16 4L4 16" className={css.stroke} />,
  left: <circle cx="10" cy="10" r="2.5" />,
  slowed: <path d="M10 2.5 18 17H2z" />,
  cut: <path d="M6.5 2h7L18 6.5v7L13.5 18h-7L2 13.5v-7z" />,
};

export function MarkIcon({ mark }: { mark: Mark }) {
  return (
    <svg viewBox="0 0 20 20" width="20" height="20" className={css.mark} data-mark={mark} aria-hidden="true">
      {SHAPE[mark]}
    </svg>
  );
}

function Row({ marks }: { marks: { id: string; mark: Mark }[] }) {
  return (
    <span className={css.cells}>
      {marks.map((m) => (
        <span key={m.id} title={`Call ${m.id}: ${MARK[m.mark].toLowerCase()}`}>
          <MarkIcon mark={m.mark} />
        </span>
      ))}
    </span>
  );
}

const count = (marks: { mark: Mark }[], ...of: Mark[]) => marks.filter((m) => of.includes(m.mark)).length;

/** Each held-back call as one mark per agent. The counts beside them are the same data in words. */
export function Marks({ short = false }: { short?: boolean }) {
  const rows = short ? MARKS.filter((r) => ["listener", "screener", "keywords"].includes(r.id)) : MARKS;
  const { scams, genuine } = HELD.listener!;
  return (
    <div className={css.marks}>
      <table>
        <caption className="unseen">How each agent did on the 24 held-back calls</caption>
        <thead>
          <tr>
            <th scope="col">Agent</th>
            <th scope="col">{scams} scam calls</th>
            <th scope="col">{genuine} genuine calls</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{NAME[r.id]}</th>
              <td data-label={`${scams} scam calls`}>
                <Row marks={r.scams} />
                <span className="small soft">
                  {count(r.scams, "early")} early, {count(r.scams, "late")} late, {count(r.scams, "missed")} missed
                </span>
              </td>
              <td data-label={`${genuine} genuine calls`}>
                <Row marks={r.genuine} />
                <span className="small soft">
                  {count(r.genuine, "left")} left alone, {count(r.genuine, "slowed")} slowed, {count(r.genuine, "cut")} cut off
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className={css.legend} aria-label="What the marks mean">
        {(Object.keys(MARK) as Mark[]).map((m) => (
          <li key={m}>
            <MarkIcon mark={m} /> {MARK[m]}
          </li>
        ))}
      </ul>
    </div>
  );
}
