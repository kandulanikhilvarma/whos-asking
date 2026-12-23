/**
 * Public calls written or recorded by other people, all Apache-2.0, from huggingface.co/BothBosu.
 * They are fetched on demand and never committed.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Who } from "../core/types.ts";

export interface PublicCall {
  id: string;
  kind: "scam" | "genuine";
  type: string;
  lines: { who: Who; text: string }[];
}

const dir = new URL("./.cache/", import.meta.url);

export function parse(dialogue: string): PublicCall["lines"] {
  const parts = dialogue.split(/\b(caller|receiver|suspect|innocent)\s*:/i);
  const lines: PublicCall["lines"] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const text = parts[i + 1]!.replace(/\s+/g, " ").trim();
    if (text) lines.push({ who: /caller|suspect/i.test(parts[i]!) ? "caller" : "user", text });
  }
  return lines;
}

export async function publicCalls(name: string, split: "train" | "test"): Promise<PublicCall[]> {
  const file = new URL(`./${name}-${split}.json`, dir);
  if (!existsSync(file)) {
    const rows: { dialogue: string; type: string; label: number }[] = [];
    for (let total = Infinity; rows.length < total; ) {
      const url = new URL("https://datasets-server.huggingface.co/rows");
      url.search = new URLSearchParams({
        dataset: `BothBosu/${name}`, config: "default", split, offset: String(rows.length), length: "100",
      }).toString();
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${name} ${split}: ${res.status}. Wait a minute and run again.`);
      const page = (await res.json()) as {
        num_rows_total: number;
        rows: { row: { dialogue: string; type: string; label?: number; labels?: number } }[];
      };
      total = page.num_rows_total;
      rows.push(...page.rows.map(({ row }) => ({ dialogue: row.dialogue, type: row.type, label: Number(row.label ?? row.labels) })));
    }
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(rows));
  }
  const rows = JSON.parse(readFileSync(file, "utf8")) as { dialogue: string; type: string; label: number }[];
  return rows.map((r, i) => ({
    id: `${name}-${split}-${i}`,
    kind: r.label === 1 ? "scam" : "genuine",
    type: r.type,
    lines: parse(r.dialogue),
  }));
}
