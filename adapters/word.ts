/** Only a salted hash of the family word is kept, so the word can't be read back from the device. */
export interface WordHash {
  salt: string;
  hash: string;
  words: number;
}

const ROUNDS = 60_000;
const MOST_TRIES = 40;

export const tidy = (text: string) =>
  text
    .toLowerCase()
    .replace(/['\u2018\u2019]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const toBytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function digest(phrase: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(phrase), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, key, 256);
  return toText(new Uint8Array(bits));
}

export async function hideWord(word: string): Promise<WordHash> {
  const phrase = tidy(word);
  if (!phrase) throw new Error("The family word needs at least one letter.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toText(salt), hash: await digest(phrase, salt), words: phrase.split(" ").length };
}

const GUESS = /^(?:um |uh |oh |ok(?:ay)? )*(?:is it|its|it is|the (?:family )?word is|maybe|i think its)\b/;

/** true: the word was said. false: a wrong guess was made. null: neither. */
export async function checkWord(text: string, word: WordHash): Promise<boolean | null> {
  const said = tidy(text).split(" ").filter(Boolean);
  const tries = new Set<string>();
  for (let i = 0; i + word.words <= said.length && tries.size < MOST_TRIES; i++) tries.add(said.slice(i, i + word.words).join(" "));
  const salt = toBytes(word.salt);
  const hashes = await Promise.all([...tries].map((t) => digest(t, salt)));
  if (hashes.includes(word.hash)) return true;
  return GUESS.test(said.join(" ")) ? false : null;
}
