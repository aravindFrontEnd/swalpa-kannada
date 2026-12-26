import { spokenMatches } from "../learning.ts";
import { prompts, type Turn } from "./ride.ts";

export type Said = { original: string; kannada: string; roman: string };
export type Recap = {
  /** Sentences the learner said in Kannada. */
  said: Said[];
  /** Sentences said in another language, with the Kannada to learn. */
  learn: Said[];
  /** Messages the character could not follow. */
  missed: string[];
  /** Lesson words the learner used in Kannada. */
  words: string[];
  messages: number;
};
const plain = (text: string) =>
  text
    .normalize()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
/** Keep the latest of any repeats, then the last few in spoken order. */
function latest<T>(items: T[], key: (item: T) => string, limit = 5) {
  return [...new Map(items.map((item) => [key(item), item])).values()].slice(
    -limit,
  );
}

export function recap(history: Turn[]): Recap {
  // Calling another auto is a control, not something to practise.
  const turns = history.filter(
    (turn) => !turn.foul && turn.original !== prompts.change,
  );
  const said: Said[] = [],
    learn: Said[] = [],
    missed: string[] = [];
  for (const { original, move, unclear } of turns) {
    // An unclear turn that has a translation means the reply was rejected.
    // The learner's sentence was fine.
    if (!move.kannada) {
      if (unclear) missed.push(original);
    } else if (/[ಅ-ಹ]/u.test(move.kannada)) {
      const own = plain(original) === plain(move.kannada);
      (own ? said : learn).push({
        original,
        kannada: move.kannada,
        roman: move.roman,
      });
    }
  }
  const known = new Set(said.map((s) => plain(s.kannada)));
  return {
    said: latest(said, (s) => plain(s.kannada)),
    learn: latest(
      learn.filter((s) => !known.has(plain(s.kannada))),
      (s) => plain(s.kannada),
    ),
    missed: latest(missed, plain, 3),
    words: [
      ...new Set(
        turns
          .filter((turn) => turn.move.kannada)
          .flatMap((turn) => spokenMatches(turn.original)),
      ),
    ],
    messages: turns.length,
  };
}
