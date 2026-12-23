import { createHmac, timingSafeEqual } from "node:crypto";
import { begin, hear } from "../core/agents.ts";
import { replay } from "../core/ledger.ts";
import type { CallEvent, Region } from "../core/types.ts";

/** Everything the phone route needs from the outside. Missing either one means the route is off. */
export interface PhoneSetup {
  token: string;
  /** The public address of this site, such as https://example.com. */
  site: string;
  region: Region;
}

export function phoneSetup(env: Partial<Record<string, string>>): PhoneSetup | null {
  const token = env.TWILIO_AUTH_TOKEN;
  const site = env.PHONE_URL?.replace(/\/+$/, "");
  return token && site?.startsWith("https://") ? { token, site, region: env.PHONE_REGION === "IN" ? "IN" : "US" } : null;
}

/** Twilio's rule: the address, then every form field in name order, signed with the account's token. */
export function signature(token: string, url: string, fields: Record<string, string> = {}): string {
  const text = Object.keys(fields)
    .sort()
    .reduce((all, name) => all + name + fields[name], url);
  return createHmac("sha1", token).update(text, "utf8").digest("base64");
}

export function signed(token: string, url: string, fields: Record<string, string>, given: string | null): boolean {
  const ours = Buffer.from(signature(token, url, fields));
  const theirs = Buffer.from(given ?? "");
  return ours.length === theirs.length && timingSafeEqual(ours, theirs);
}

const xml = (text: string) => text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The Screener answers. Its opening line already says that an assistant is on the call. */
export function answer({ site, region }: PhoneSetup): string {
  const socket = `${site.replace(/^https/, "wss")}/api/phone/ws`;
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Connect><ConversationRelay url="${xml(socket)}" language="en-${region}" /></Connect></Response>`;
}

export type Out = { type: "text"; token: string; last: true } | { type: "end"; handoffData: string };

/**
 * One phone call. Twilio turns speech into text and text into speech, so this only passes lines to the
 * Screener and its replies back. The same agent runs in the browser.
 */
export class PhoneCall {
  #log: CallEvent[] = [];
  #start: number;

  constructor(
    private region: Region,
    private clock: () => number = Date.now,
  ) {
    this.#start = clock();
  }

  get log(): readonly CallEvent[] {
    return this.#log;
  }

  read(raw: string): Out[] {
    let message: { type?: unknown; voicePrompt?: unknown; last?: unknown };
    try {
      message = JSON.parse(raw);
    } catch {
      return [];
    }
    if (message?.type === "setup" && !this.#log.length) return this.#move(begin("screener", this.region));
    if (message?.type === "prompt" && message.last !== false && typeof message.voicePrompt === "string" && this.#log.length)
      return this.#move(hear(this.#log, { who: "caller", text: message.voicePrompt.slice(0, 2000), at: this.clock() - this.#start }));
    return [];
  }

  #move(next: CallEvent[]): Out[] {
    const fresh = next.slice(this.#log.length);
    this.#log = next;
    const out: Out[] = fresh.flatMap((e) => (e.type === "action" && e.action.type === "say" ? [{ type: "text", token: e.action.text, last: true }] : []));
    if (fresh.some((e) => e.type === "ended")) {
      const summary = next.findLast((e) => e.type === "action" && e.action.type === "summary");
      const text = summary?.type === "action" && summary.action.type === "summary" ? summary.action.text : "";
      out.push({ type: "end", handoffData: JSON.stringify({ outcome: replay(next).outcome, summary: text }) });
    }
    return out;
  }
}

/** How long to let the goodbye play before the line closes, at an unhurried speaking pace. */
export const goodbyeTime = (text: string) => 1000 + text.split(/\s+/).length * 400;
