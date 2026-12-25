import { words, lines } from "./content.ts";
import { vocabulary } from "./learning.ts";
import { topics, type Card } from "./topics.ts";
import { pictures } from "./pictures.ts";

// Prefer the everyday picture when the alphabet book also illustrates a word.
const pool: Card[] = [
  ...topics.flatMap((t) => t.cards).filter((c) => c.art.startsWith("/")),
  ...Object.values(pictures)
    .filter((p) => !["Puff of breath", "Knowledge"].includes(p.word[2]))
    .map((p) => ({ row: p.word, art: p.src })),
];
const seen = new Set<string>();
export const deck = pool.filter((c) => {
  const key = c.row[0].normalize();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

const mod = (n: number, size: number) => ((n % size) + size) % size;
// Step through unrelated categories and visit every card before repeating.
export function dailyPlan(day: number, selected?: number) {
  const epoch = Date.UTC(2026, 11, 24) / 86400000;
  const start = deck.findIndex((c) => c.row[0] === "ಕಾಫಿ");
  const index = selected ?? mod((day - epoch) * 47 + start, deck.length);
  const card = deck[index];
  const third = (["listen", "meaning", "recall"] as const)[mod(day, 3)];
  const tasks =
    day % 2
      ? (["picture", "sentence", third] as const)
      : (["sentence", "picture", third] as const);
  function choices(step: number) {
    const pool = deck.filter(
      (c) =>
        c.art !== card.art &&
        c.row.slice(2).every((s, i) => s !== card.row[i + 2]),
    );
    const first = pool[mod(day * 31 + step * 23, pool.length)];
    const rest = pool.filter(
      (c) =>
        c.art !== first.art &&
        c.row.slice(2).every((s, i) => s !== first.row[i + 2]),
    );
    const cards = [first, rest[mod(day * 17 + step * 13, rest.length)]];
    cards.splice(mod(day * 7 + step * 2 + Math.floor(day / 3), 3), 0, card);
    return cards;
  }
  return { card, index, tasks, choices };
}
export const dailyKey = "swalpa-daily-word-v1";
export type DailyState = {
  day: number;
  step: number;
  attempts: boolean[];
  solved: boolean;
};
export function restoreDaily(day: number): DailyState {
  try {
    const s = JSON.parse(localStorage.getItem(dailyKey) || "null");
    if (
      s?.day === day &&
      Number.isInteger(s.step) &&
      s.step >= 0 &&
      s.step <= 3 &&
      Array.isArray(s.attempts) &&
      typeof s.solved === "boolean"
    )
      return s;
  } catch {}
  return { day, step: 0, attempts: [], solved: false };
}

export const wordLibrary = [
  ...words,
  ...vocabulary.filter(
    (r) =>
      r.length === 6 &&
      r[2] !== "Puff of breath" &&
      ![...words, ...lines].some((original) => original[0] === r[0]),
  ),
];
export const shareRows = [
  ...words,
  ...lines,
  ...wordLibrary.slice(words.length),
];
export function shareIndex(word: string) {
  return shareRows.findIndex((r) => r[0] === word);
}
