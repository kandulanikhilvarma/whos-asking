import sources from "@/content/sources.json";

export interface Source {
  id: string;
  topic: string;
  title: string;
  by: string;
  date: string | null;
  href: string;
  note: string;
}
export const SOURCES = sources as Source[];

/** A link to where a number came from. It names a source we hold, or the build fails. */
export function From({ id, children }: { id: string; children: React.ReactNode }) {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new Error(`No source called ${id}`);
  return (
    <a href={s.href} title={s.title}>
      {children}
    </a>
  );
}

export function SourceItem({ id }: { id: string }) {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new Error(`No source called ${id}`);
  return (
    <li>
      <a href={s.href}>{s.title}</a>
      <p className="small soft">
        {s.by}
        {s.date ? `, ${s.date.slice(0, 4)}` : ""}
      </p>
      <p>{s.note}</p>
    </li>
  );
}
