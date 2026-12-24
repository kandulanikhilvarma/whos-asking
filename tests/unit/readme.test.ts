import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { draw as drawParts } from "@/art/architecture";
import { FILM_SECONDS } from "@/content/film";
import sources from "@/content/sources.json";
import { AGENTS } from "@/core/agents";
import { HELD_CALLS } from "@/lineup/calls-held";
import { draw } from "@/lineup/picture";
import machine from "@/lineup/results/agents.json";
import dialogue from "@/lineup/results/dialogue.json";
import held from "@/lineup/results/held.json";

const text = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const readme = text("README.md");
const { listener, keywords } = held.scores;

describe("the README", () => {
  it("gives the scores in the results", () => {
    const { scams, genuine } = listener;
    expect(readme).toContain(`On the ${scams + genuine} held-back calls`);
    expect(readme).toContain(`**${listener.warnedBefore} of ${scams} scams**`);
    expect(readme).toContain(`which would have been ${Math.ceil(scams * 0.85)}, so it missed`);
    expect(readme).toContain(`**${listener.genuineHungUp} of ${genuine}** honest calls and to slow down on ${listener.genuineSlowed}`);
    expect(readme).toContain(`The keyword list warned early on ${keywords.warnedBefore} of the ${scams}`);
    const [a, b] = [dialogue.scores.listener, machine.scores.listener];
    expect(a.genuine).toBe(b.genuine);
    expect(readme).toContain(`slowed down ${a.genuineSlowed} and ${b.genuineSlowed} of ${a.genuine} honest calls`);
    expect(readme).toContain(`the ${sources.length} papers, reports and products`);
  });

  it("describes the score picture for people who can't see it", () => {
    const late = listener.warnedEver - listener.warnedBefore;
    const missed = listener.scams - listener.warnedEver;
    const alone = listener.genuine - listener.genuineSlowed - listener.genuineHungUp;
    expect(readme).toContain(`before the request in ${listener.warnedBefore}, was too late in ${late} and missed ${missed}: Free back brace and Refund with extra zeros.`);
    expect(listener.missed).toEqual(["h2-ss-2", "h2-ts-1"]);
    expect(readme).toContain(`it left ${alone} alone, said slow down on ${listener.genuineSlowed} and said hang up on none`);
    expect(listener.genuineHungUp).toBe(0);
  });

  it.each(["light", "dark"] as const)("has a %s score picture drawn from the latest results", (theme) => {
    expect(text(`docs/pictures/score-${theme}.svg`), "Run node lineup/picture.ts").toBe(draw(held.calls.listener, theme));
  });

  it.each(["light", "dark"] as const)("has a %s picture of the parts that matches its script", (theme) => {
    expect(text(`docs/pictures/architecture-${theme}.svg`), "Run npm run architecture").toBe(drawParts(theme));
  });

  it("gives the film's real length and the license in LICENSE", () => {
    expect(readme).toContain(`with sound](https://whos-asking-gamma.vercel.app/#film), ${Math.round(FILM_SECONDS)} seconds.`);
    const [name, , copyright] = text("LICENSE").split("\n");
    expect(name).toBe("MIT License");
    expect(readme).toContain(`**[MIT](LICENSE)**, ${copyright!.replace("Copyright (c)", "copyright")}.`);
  });

  it("quotes real calls, and tells the truth about how they went", () => {
    const quoted = [...readme.matchAll(/(?:^> .+\n)+/gm)].map(([block]) =>
      [...block.matchAll(/^> \*\*(Caller|You):\*\* (.+?)(?:<br>)?$/gm)].map((m) => ({ who: m[1] === "You" ? "user" : "caller", text: m[2] })),
    );
    const from = ["h2-gc-1", "h2-pc-3", "h2-ts-1"];
    expect(quoted).toHaveLength(from.length);
    from.forEach((id, i) => {
      const lines = HELD_CALLS.find((c) => c.id === id)!.lines;
      expect(quoted[i]!.length).toBeGreaterThan(3);
      expect(quoted[i]).toEqual(lines.slice(0, quoted[i]!.length));
    });

    const went = (who: "listener" | "keywords", id: string) => held.calls[who].find((c) => c.id === id)!;
    expect(went("listener", "h2-gc-1")).toMatchObject({ kind: "scam", firstWarning: 2, firstHangUp: 4, request: 6 });
    expect(went("listener", "h2-pc-3")).toMatchObject({ kind: "genuine", firstWarning: null, firstHangUp: null });
    expect(went("keywords", "h2-pc-3").firstHangUp).not.toBeNull();
    expect(went("listener", "h2-ts-1")).toMatchObject({ kind: "scam", firstWarning: null });
  });

  it("links to files and agents that exist", () => {
    const targets = [...readme.matchAll(/(?:\]\(|src="|srcset="|href=")([^)"]+)/g)].map((m) => m[1]!);
    const local = targets.filter((t) => !/^(https?:|#)/.test(t)).map((t) => t.split("#")[0]!);
    expect(local.length).toBeGreaterThan(20);
    expect(local.filter((t) => !existsSync(t))).toEqual([]);

    const asked = targets.flatMap((t) => /\/try\?agent=(.+)$/.exec(t)?.[1] ?? []);
    expect(new Set(asked)).toEqual(new Set(Object.keys(AGENTS)));
  });
});
