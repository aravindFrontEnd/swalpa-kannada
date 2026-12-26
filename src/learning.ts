import { words, lines, lessonLines } from "./content.ts";
import { fingerprint } from "./progress.ts";
import cards from "./cards.json" with { type: "json" };

/** Warm-up words with a photo, and the photo for each word that has one. */
export const pictures: Record<string, string> = cards.pictures;
const from = (source: string[][], ...ids: number[]) =>
  ids.map((i) => source[i]);
const unique = (rows: string[][]) => [
  ...new Map(rows.map((r) => [r[0], r])).values(),
];
const known = [...words, ...cards.words];
const named = (...names: string[]) =>
  names.map((name) => known.find((row) => row[2] === name)!);
const vegetables = known.filter((row) =>
  pictures[row[0]]?.startsWith("/photos/veg-"),
);
// Keep original conversation IDs stable so existing notebooks still work.
export const scenarios = [
  {
    id: 0,
    goal: "Ask for the meter|மீட்டர் போடச் சொல்லுங்கள்|मीटर से चलने को कहें|മീറ്റർ ഇടാൻ പറയൂ",
    rows: unique([
      ...from(words, 23, 24, 25, 26, 38, 39, 40, 41, 45),
      ...from(lines, 5, 7, 8, 9, 10, 11),
    ]),
  },
  {
    id: 1,
    goal: "Ask for a code review|குறியீட்டைச் சரிபார்க்கச் சொல்லுங்கள்|कोड की समीक्षा कराएँ|കോഡ് പരിശോധിക്കാൻ പറയൂ",
    rows: unique([
      ...from(words, 1, 17, 28, 29, 44, 45, 50),
      ...from(lines, 4, 6, 12, 13, 14, 15),
    ]),
  },
  {
    id: 2,
    goal: "Buy vegetables|காய்கறிகள் வாங்குங்கள்|सब्ज़ियाँ खरीदें|പച്ചക്കറി വാങ്ങൂ",
    rows: unique([
      ...vegetables,
      ...from(words, 7, 26, 33, 36, 37),
      ...from(lines, 16, 17, 18, 19, 20),
    ]),
  },
  {
    id: 4,
    goal: "Buy a ticket to Majestic|மெஜஸ்டிக்கிற்கு டிக்கெட் வாங்குங்கள்|मैजेस्टिक का टिकट लें|മജസ്റ്റിക്കിലേക്ക് ടിക്കറ്റ് വാങ്ങൂ",
    rows: unique([
      ...from(words, 4, 7, 25, 26, 41, 42, 43),
      ...from(lines, 5, 25, 26, 27, 28, 29),
    ]),
  },
  {
    id: 5,
    goal: "Talk about class and homework|வகுப்பு, வீட்டுப்பாடம் பற்றிப் பேசுங்கள்|कक्षा और होमवर्क पर बात करें|ക്ലാസും ഹോംവർക്കും സംസാരിക്കൂ",
    rows: unique([
      ...named("Bag", "Pencil", "Chair", "Book", "Clock"),
      ...named("Read", "Write", "Sit down"),
      ...from(words, 1, 28, 29, 44, 45, 50, 52),
    ]),
  },
  {
    id: 6,
    goal: "Explain what hurts|எங்கே வலிக்கிறது என்று சொல்லுங்கள்|बताएँ कहाँ दर्द है|എവിടെയാണ് വേദന എന്ന് പറയൂ",
    rows: unique([
      ...from(words, 3, 10, 11, 22, 23, 28, 29, 30, 44, 53),
      ...from(lines, 4, 6, 13),
      ...named("Lie down to sleep", "Sit down"),
    ]),
  },
];
export const reviewId = -1;
export const vocabulary = unique([
  ...words,
  ...lines,
  ...cards.words,
  ...lessonLines,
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
export const policyKey = "swalpa-practice-words";
export function rewards(): Rewards {
  try {
    return JSON.parse(localStorage.getItem(policyKey) || "{}");
  } catch {
    return {};
  }
}
export function record(word: string, skill: Skill, ok: boolean) {
  const b = book(),
    now = Date.now(),
    stats = rewards(),
    updated = outcome(stats, b[word], skill, ok, now);
  b[word] = assess(b[word], skill, ok, now);
  if (skill !== "conversation" && skill !== "writing") b[word].lastMode = skill;
  try {
    if (updated !== stats)
      localStorage.setItem(policyKey, JSON.stringify(updated));
    localStorage.setItem(bookKey, JSON.stringify(b));
    // Tells sync.ts there is something new to save online.
    globalThis.dispatchEvent?.(new Event("swalpa-progress"));
  } catch {
    window.dispatchEvent(new Event("lesson-storage"));
  }
}
export const spokenKey = "swalpa-spoken-1";
/** Remember how many words Saaras heard in a Kannada line. Only a better try counts. */
export function recordSpoken(line: string, words: number) {
  try {
    const all = JSON.parse(localStorage.getItem(spokenKey) || "{}");
    const key = fingerprint(line);
    if (words <= (all[key] ?? 0)) return;
    localStorage.setItem(spokenKey, JSON.stringify({ ...all, [key]: words }));
    globalThis.dispatchEvent?.(new Event("swalpa-progress"));
  } catch {
    window.dispatchEvent(new Event("lesson-storage"));
  }
}
// Sentences saved from live chats. The meaning is what the learner said,
// so it fills every language column.
export const phraseKey = "swalpa-phrases-1";
export function savedPhrases(): string[][] {
  try {
    const rows = JSON.parse(localStorage.getItem(phraseKey) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}
export function sendToReview(phrases: [string, string, string][]) {
  const known = new Set(vocabulary.map((row) => row[0]));
  const rows = phrases
    .filter(([kannada]) => !known.has(kannada))
    .map(([kannada, roman, said]) => [kannada, roman, said, said, said, said]);
  try {
    localStorage.setItem(
      phraseKey,
      JSON.stringify(unique([...savedPhrases(), ...rows]).slice(-60)),
    );
  } catch {
    window.dispatchEvent(new Event("lesson-storage"));
    return false;
  }
  for (const [kannada] of phrases) record(kannada, "conversation", false);
  return true;
}
export const reviewRows = () => unique([...vocabulary, ...savedPhrases()]);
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
