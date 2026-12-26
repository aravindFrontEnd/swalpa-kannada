import type { Book, Entry } from "./learning.ts";

/** Everything a learner keeps. The same shape is saved in the browser and the database. */
export type Progress = {
  stars: string[];
  book: Book;
  rewards: Record<string, { trials: number; hits: number }>;
  phrases: string[][];
  /** The most words heard in each line said aloud. Lines are kept as short fingerprints, not text. */
  spoken: Record<string, number>;
};
const skills = ["recognition", "recall", "listening", "writing", "conversation", "reading"] as const;
const modes = ["recognition", "reading", "listening", "recall"] as const;
const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
const word = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 500 && !value.includes("\0");

function entry(value: Record<string, unknown>): Entry {
  const done = isObject(value.skills) ? value.skills : {};
  const lastMode = modes.find((mode) => mode === value.lastMode);
  return {
    ...(lastMode && { lastMode }),
    right: count(value.right),
    wrong: count(value.wrong),
    due: count(value.due),
    last: count(value.last),
    interval: Math.min(30, count(value.interval)),
    skills: Object.fromEntries(
      skills.filter((skill) => count(done[skill])).map((skill) => [skill, count(done[skill])]),
    ),
    retained: value.retained === true,
  };
}
/** Keeps only what Swalpa understands. Used on anything from a browser, the network or the database. */
export function cleanProgress(value: unknown): Progress {
  const from = isObject(value) ? value : {};
  const rows = (list: unknown) => (Array.isArray(list) ? list : []);
  const pairs = (map: unknown) => (isObject(map) ? Object.entries(map) : []);
  return {
    stars: [...new Set(rows(from.stars).filter((star) => word(star) && star.length <= 60))].slice(0, 200),
    book: Object.fromEntries(
      pairs(from.book)
        .filter(([key, value]) => word(key) && key !== "__proto__" && isObject(value))
        .slice(0, 1000)
        .map(([key, value]) => [key, entry(value as Record<string, unknown>)]),
    ),
    rewards: Object.fromEntries(
      pairs(from.rewards)
        .filter(([key, value]) => (modes as readonly string[]).includes(key) && isObject(value))
        .map(([key, value]) => {
          const { trials, hits } = value as Record<string, unknown>;
          return [key, { trials: count(trials), hits: Math.min(count(trials), count(hits)) }];
        }),
    ),
    phrases: rows(from.phrases)
      .filter((row) => Array.isArray(row) && row.length >= 3 && row.length <= 6 && row.every(word))
      .slice(-60),
    spoken: Object.fromEntries(
      pairs(from.spoken)
        .filter(([key, value]) => /^[0-9a-z]{1,7}$/.test(key) && count(value) >= 1)
        .slice(0, 500)
        .map(([key, value]) => [key, Math.min(40, Math.floor(count(value)))]),
    ),
  };
}
/** The same line always gets the same fingerprint, whatever its punctuation. */
export function fingerprint(line: string) {
  let hash = 0x811c9dc5;
  for (const letter of line.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, ""))
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193);
  return (hash >>> 0).toString(36);
}
/** Joins progress from two places. Nothing earned in either is lost. */
export function mergeProgress(kept: Progress, latest: Progress): Progress {
  const book = new Map(Object.entries(kept.book));
  for (const [key, value] of Object.entries(latest.book)) {
    const old = book.get(key);
    // The more recent practice knows best when the word is due.
    if (!old || value.last > old.last || (value.last === old.last && value.right + value.wrong >= old.right + old.wrong))
      book.set(key, value);
  }
  const rewards = { ...kept.rewards };
  for (const [key, value] of Object.entries(latest.rewards))
    if (value.trials >= (rewards[key]?.trials ?? 0)) rewards[key] = value;
  const spoken = { ...kept.spoken };
  for (const [key, value] of Object.entries(latest.spoken)) spoken[key] = Math.max(value, spoken[key] ?? 0);
  return {
    spoken,
    stars: [...new Set([...kept.stars, ...latest.stars])],
    book: Object.fromEntries(book),
    rewards,
    phrases: [...new Map([...kept.phrases, ...latest.phrases].map((row) => [row[0], row])).values()].slice(-60),
  };
}

// No I, O, 0 or 1, which are easy to mix up when copying from another screen.
const letters = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return showCode(Array.from(bytes, (byte) => letters[byte % 32]).join(""));
}
const showCode = (code: string) => code.match(/.{4}/g)!.join("-");
/** Accepts a typed code with or without dashes, in any case. */
export function readCode(value: unknown) {
  if (typeof value !== "string" || value.length > 40) return;
  const code = value.toUpperCase().replace(/[\s-]/g, "");
  return /^[2-9A-HJ-NP-Z]{12}$/.test(code) ? showCode(code) : undefined;
}
