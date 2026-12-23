/** Writes docs/BIBLIOGRAPHY.md from content/sources.json, the same list the research page shows. */
import { readFileSync, writeFileSync } from "node:fs";

const TOPICS = {
  detect: "Spotting a scam call",
  voice: "Fake voices",
  attack: "What attackers can do",
  bait: "Answering back",
  people: "The people being called",
  warn: "Warnings",
  privacy: "Privacy and law",
  money: "Money lost",
  market: "Products and companies",
};
const all = JSON.parse(readFileSync("content/sources.json", "utf8"));
const missing = all.filter((s) => !TOPICS[s.topic]);
if (missing.length) throw new Error(`No heading for: ${missing.map((s) => s.id).join(", ")}`);

const parts = Object.entries(TOPICS).map(([id, name]) => {
  const rows = all.filter((s) => s.topic === id).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  return `## ${name}\n\n${rows.map((s) => `- [${s.title}](${s.href}). ${[s.by, s.date].filter(Boolean).join(", ")}. ${s.note}`).join("\n")}`;
});
writeFileSync(
  "docs/BIBLIOGRAPHY.md",
  `# Bibliography\n\n${all.length} sources. The notes are ours. For papers they rest on the abstract unless they say otherwise.\n\nMade by \`node scripts/bibliography.mjs\` from [\`content/sources.json\`](../content/sources.json). Edit that file, not this one.\n\n${parts.join("\n\n")}\n`,
);
