import type { Feeling } from "./faces.ts";
import type { Tongue } from "../languages.ts";
import { lines } from "./lines.ts";
import type { Step } from "./work.ts";
export const drivers = [
  { name: "Ravi", speaker: "shubh" },
  { name: "Manju", speaker: "rohan" },
];
/** Kannada, its reading and English, plus the meaning in other languages when known. */
export type Line = { kn: string; roman: string; en: string } & {
  [language in Tongue]?: string;
};
export type Move = {
  kannada: string;
  roman: string;
  /** The Kannada translated back, to show what it really says. */
  meaning?: string;
  /** Sarvam's probability, 0 to 1, that the Kannada matches the original. */
  score?: number;
  failed?: boolean;
};
/** Lesson-line words Sarvam heard: on the first try, and on the best one. */
export type Practice = { first: number; best: number; total: number };
export type Turn = {
  id?: string;
  /** The reply is here, and the Kannada for the learner's line is on its way. */
  translating?: boolean;
  practice?: Practice;
  original: string;
  /** The language the learner used, when it was not Kannada. */
  language?: Tongue;
  /** Bad language: the words themselves are never kept. */
  foul?: boolean;
  style?: DriverStyle;
  move: Move;
  driver: string;
  reply: Line;
  recording?: string;
  unclear?: boolean;
  feeling?: Feeling;
  replyScore?: number;
  /** The Sarvam requests behind this turn. */
  steps?: Step[];
  /** What the learner could say next. */
  ideas?: string[];
};
export const styles = [
  "Natural",
  "Warm",
  "Strict",
  "Cunning",
  "Rude",
  "Filmy",
] as const;
export type DriverStyle = (typeof styles)[number];
export function driverStyle(value: unknown): DriverStyle {
  return styles.find((style) => style === value) ?? "Natural";
}
const openings = {
  Natural: "warm",
  Filmy: "filmy",
  Warm: "warm",
  Strict: "strict",
  Cunning: "cunning",
  Rude: "rude",
} as const;
export function initial(style: DriverStyle = "Natural") {
  return {
    driver: 0,
    style,
    destination: "",
    fare: 0,
    meter: false,
    complete: false,
    memory: "",
    reply: lines[openings[style]] as Line,
  };
}
export type Ride = ReturnType<typeof initial>;
export const prompts = { change: "Call another auto" };
/** Ways to begin with the auto driver. */
export const openers = [
  "Can you take me to the metro station?",
  "How much to Majestic?",
  "Could we use the meter?",
  "How is your day going?",
];
export const storageKey = "swalpa.arcade.chat.v3";
export const freshChat = (style: DriverStyle = "Natural") => ({
  ride: initial(style),
  history: [] as Turn[],
});
export type Conversation = ReturnType<typeof freshChat>;
export function restoreChat(key = storageKey): Conversation {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    if (saved && drivers[saved.ride.driver] && Array.isArray(saved.history))
      return {
        ...saved,
        ride: { ...saved.ride, style: driverStyle(saved.ride.style) },
        // A translation that was still on its way when the page closed is lost.
        history: saved.history.map((turn: Turn) =>
          turn.translating
            ? {
                ...turn,
                translating: undefined,
                move: { ...turn.move, failed: true },
              }
            : turn,
        ),
      };
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return freshChat();
}
export function saveChat(chat: Conversation, key = storageKey) {
  try {
    if (!chat.history.length) sessionStorage.removeItem(key);
    else
      sessionStorage.setItem(
        key,
        JSON.stringify(chat, (key, value) =>
          key === "recording" ? undefined : value,
        ),
      );
  } catch {
    /* Keep the conversation usable in memory. */
  }
}
export function recentTurns(turns: Turn[]) {
  return turns
    .filter((turn) => !turn.unclear)
    .slice(-12)
    .map(({ original, driver, reply }) => ({
      passenger: original,
      driver,
      answer: reply.kn,
    }));
}
