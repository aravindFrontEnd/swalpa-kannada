import { alphabet, words, lines } from "./content.ts";
import { topics } from "./topics.ts";
import { pictures } from "./pictures.ts";

export const consonants = alphabet[1];
const signs = [
  "",
  "ಾ",
  "ಿ",
  "ೀ",
  "ು",
  "ೂ",
  "ೃ",
  "ೆ",
  "ೇ",
  "ೈ",
  "ೊ",
  "ೋ",
  "ೌ",
  "ಂ",
  "ಃ",
];
export const families = consonants.map(([letter, roman]) =>
  signs.map((sign, i) => [
    letter + sign,
    roman.slice(0, -1) + alphabet[0][i][1],
  ]),
);
export const joins = consonants.map(([a, roman]) =>
  consonants.map(([b, sound]) => [a + "್" + b, roman.slice(0, -1) + sound]),
);
export const digits = Array.from("೦೧೨೩೪೫೬೭೮೯").map((n, i) => [n, String(i)]);
export const extraLetters = [...families.flat(), ...joins.flat(), ...digits];
const from = (source: string[][], ...ids: number[]) =>
  ids.map((i) => source[i]);
const category = (i: number) => topics[i].cards.map((c) => c.row);
const unique = (rows: string[][]) => [
  ...new Map(rows.map((r) => [r[0], r])).values(),
];
// Keep original conversation IDs stable so existing notebooks still work.
export const scenarios = [
  {
    id: 0,
    art: "/gallery/36.webp",
    goal: "Ask for the meter|மீட்டர் போடச் சொல்லுங்கள்|मीटर से चलने को कहें|മീറ്റർ ഇടാൻ പറയൂ",
    rows: unique([
      ...from(words, 23, 24, 25, 26, 38, 39, 40, 41, 45),
      ...from(lines, 5, 7, 8, 9, 10, 11),
    ]),
  },
  {
    id: 1,
    art: "",
    goal: "Ask for a code review|குறியீட்டைச் சரிபார்க்கச் சொல்லுங்கள்|कोड की समीक्षा कराएँ|കോഡ് പരിശോധിക്കാൻ പറയൂ",
    rows: unique([
      ...from(words, 1, 17, 28, 29, 44, 45, 50),
      ...from(lines, 4, 6, 12, 13, 14, 15),
    ]),
  },
  {
    id: 2,
    art: "/gallery/12.webp",
    goal: "Buy vegetables|காய்கறிகள் வாங்குங்கள்|सब्ज़ियाँ खरीदें|പച്ചക്കറി വാങ്ങൂ",
    rows: unique([
      ...category(1),
      ...from(words, 7, 26, 33, 36, 37),
      ...from(lines, 16, 17, 18, 19, 20),
    ]),
  },
  {
    id: 4,
    art: "/gallery/37.webp",
    goal: "Buy a ticket to Majestic|மெஜஸ்டிக்கிற்கு டிக்கெட் வாங்குங்கள்|मैजेस्टिक का टिकट लें|മജസ്റ്റിക്കിലേക്ക് ടിക്കറ്റ് വാങ്ങൂ",
    rows: unique([
      ...from(words, 4, 7, 25, 26, 41, 42, 43),
      ...from(lines, 5, 25, 26, 27, 28, 29),
    ]),
  },
];
export const reviewId = -1;
export const vocabulary = unique([
  ...alphabet.flat(),
  ...words,
  ...lines,
  ...Object.values(pictures).map((p) => p.word),
  ...topics.flatMap((t) => t.cards.map((c) => c.row)),
]);
export type Skill =
  | "recognition"
  | "recall"
  | "listening"
  | "writing"
  | "conversation"
  | "reading";
// A small bandit for repeat practice. Credit the previous mode only when
// independent recall is checked after the interval, not on an immediate retry.
type Mode = "recognition" | "reading" | "listening" | "recall";
type Rewards = Partial<Record<Mode, { trials: number; hits: number }>>;
export type Entry = {
  picture?: { attempts: number; correct: boolean; last: number };
  lastMode?: Mode;
  right: number;
  wrong: number;
  due: number;
  last: number;
  interval: number;
  skills: Partial<Record<Skill, number>>;
  retained: boolean;
};
export type Book = Record<string, Entry>;
export const bookKey = "swalpa-mastery-1";
export function book(): Book {
  try {
    return JSON.parse(localStorage.getItem(bookKey) || "{}");
  } catch {
    return {};
  }
}
export function assess(
  prev: Entry | undefined,
  skill: Skill,
  ok: boolean,
  now: number,
): Entry {
  const old = prev ?? {
    right: 0,
    wrong: 0,
    due: 0,
    last: 0,
    interval: 0,
    skills: {},
    retained: false,
  };
  const delayed = old.interval > 0 && now >= old.due;
  const interval = !ok
    ? 0
    : !old.interval
      ? 1
      : delayed
        ? Math.min(30, old.interval * 2)
        : old.interval;
  const due = !ok
    ? now
    : !old.interval || delayed
      ? now + interval * 86400000
      : old.due;
  return {
    ...(prev?.picture ? { picture: prev.picture } : {}),
    right: old.right + Number(ok),
    wrong: old.wrong + Number(!ok),
    last: now,
    due,
    interval,
    retained: ok && (old.retained || delayed),
    skills: { ...old.skills, [skill]: (old.skills[skill] ?? 0) + Number(ok) },
  };
}
export function outcome(
  stats: Rewards,
  prior: Entry | undefined,
  skill: Skill,
  ok: boolean,
  now: number,
): Rewards {
  if (
    !prior?.lastMode ||
    !prior.interval ||
    now < prior.due ||
    skill !== "recall"
  )
    return stats;
  const k = prior.lastMode,
    old = stats[k] ?? { trials: 0, hits: 0 };
  return {
    ...stats,
    [k]: { trials: old.trials + 1, hits: old.hits + Number(ok) },
  };
}
export function suggest(
  entry: Entry | undefined,
  stats: Rewards,
  sound: boolean,
  random = Math.random,
): Mode {
  if (!entry?.skills.recognition) return "recognition";
  if (!entry.skills.recall || entry.due <= Date.now()) return "recall";
  const modes: Mode[] = sound
    ? ["reading", "listening", "recall", "recognition"]
    : ["reading", "recall", "recognition"];
  const value = (k: Mode) =>
    ((stats[k]?.hits ?? 0) + 1) / ((stats[k]?.trials ?? 0) + 2);
  if (random() < 0.15) return modes[Math.floor(random() * modes.length)];
  return modes.sort((a, b) => value(b) - value(a))[0];
}
const policyKey = (word: string) =>
  "swalpa-practice-" +
  (alphabet.flat().some((r) => r[0] === word) ? "letters" : "words");
export function rewards(word: string): Rewards {
  try {
    return JSON.parse(localStorage.getItem(policyKey(word)) || "{}");
  } catch {
    return {};
  }
}
export function record(
  word: string,
  skill: Skill,
  ok: boolean,
  picture = false,
) {
  const b = book(),
    now = Date.now(),
    stats = rewards(word),
    updated = outcome(stats, b[word], skill, ok, now);
  b[word] = assess(b[word], skill, ok, now);
  if (picture)
    b[word].picture = {
      attempts: (b[word].picture?.attempts ?? 0) + 1,
      correct: ok,
      last: now,
    };
  if (skill !== "conversation" && skill !== "writing") b[word].lastMode = skill;
  try {
    if (updated !== stats)
      localStorage.setItem(policyKey(word), JSON.stringify(updated));
    localStorage.setItem(bookKey, JSON.stringify(b));
  } catch {
    window.dispatchEvent(new Event("lesson-storage"));
  }
}
export function dueFirst(rows: string[][], b = book(), now = Date.now()) {
  const weight = (s: string) =>
    !b[s] ? 1 : b[s].interval === 0 ? -1 : b[s].due <= now ? 0 : 2;
  return [...rows].sort(
    ([a], [c]) => weight(a) - weight(c) || (b[a]?.due || 0) - (b[c]?.due || 0),
  );
}
export function spokenMatches(input: string) {
  const parts = new Set(input.normalize().split(/[^\p{L}\p{M}\u200c\u200d]+/u));
  return vocabulary
    .filter(
      (r) => r.length > 2 && r[0].length > 1 && parts.has(r[0].normalize()),
    )
    .map((r) => r[0]);
}
