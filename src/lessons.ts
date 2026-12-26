import { pictures, scenarios, vocabulary, type Book } from "./learning.ts";
import { heardWords, type HeardWord } from "./arcade/heard.ts";

/** One word, its picture, and a sentence that uses it. */
export type Step = {
  word: string[];
  sentence: string[];
  picture: string;
  /** Shown until the picture has been added. */
  emoji: string;
};
const find = (kannada: string) => {
  const row = vocabulary.find(([word]) => word === kannada);
  if (!row) throw Error("Missing lesson text: " + kannada);
  return row;
};
// Word, sentence, picture name in public/photos/words, stand-in.
const plan: Record<number, [string, string, string, string][]> = {
  0: [
    ["ಹೋಗಿ", "ಮೆಟ್ರೋ ಸ್ಟೇಷನ್‌ಗೆ ಹೋಗಿ", "go", "🛺"],
    ["ಎಡ", "ಎಡಕ್ಕೆ ಹೋಗಿ", "left", "⬅️"],
    ["ಬಲ", "ಬಲಕ್ಕೆ ಹೋಗಿ", "right", "➡️"],
    ["ನಿಲ್ಲಿಸಿ", "ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ", "stop", "✋"],
    ["ಎಷ್ಟು", "ಎಷ್ಟು ಆಗುತ್ತೆ?", "how-much", "💰"],
  ],
  1: [
    ["ನಮಸ್ಕಾರ", "ನಮಸ್ಕಾರ, ಬನ್ನಿ", "hello", "🙏"],
    ["ಕೆಲಸ", "ಕೆಲಸ ಹೇಗಿದೆ?", "work", "💻"],
    ["ಸಹಾಯ", "ನನಗೆ ಸಹಾಯ ಬೇಕು", "help", "🤝"],
    ["ಕಾಫಿ", "ಒಂದು ಕಾಫಿ ಕೊಡಿ", "coffee", "☕"],
    ["ನಾಳೆ", "ನಾಳೆ ಬನ್ನಿ", "tomorrow", "📅"],
  ],
  2: [
    ["ತರಕಾರಿ", "ತರಕಾರಿ ಬೇಕು", "vegetables", "🧺"],
    ["ಟೊಮೇಟೊ", "ಟೊಮೇಟೊ ಕಿಲೋ ಎಷ್ಟು?", "", "🍅"],
    ["ಈರುಳ್ಳಿ", "ಈರುಳ್ಳಿ ಕೊಡಿ", "", "🧅"],
    ["ಅರ್ಧ", "ಅರ್ಧ ಕಿಲೋ ಕೊಡಿ", "half", "⚖️"],
    ["ಚೀಲ", "ಚೀಲ ಬೇಡ", "", "🛍️"],
  ],
  4: [
    ["ಬಸ್", "ಬಸ್ ಎಲ್ಲಿ?", "", "🚌"],
    ["ಒಂದು", "ಒಂದು ಟಿಕೆಟ್ ಕೊಡಿ", "one", "☝️"],
    ["ಎಷ್ಟು", "ಟಿಕೆಟ್ ಎಷ್ಟು?", "how-much", "💰"],
    ["ಟಿಕೆಟ್", "ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಒಂದು ಟಿಕೆಟ್ ಕೊಡಿ", "ticket", "🎫"],
    ["ನಿಲ್ಲಿಸಿ", "ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ", "stop", "✋"],
  ],
  5: [
    ["ಪುಸ್ತಕ", "ಪುಸ್ತಕ ಕೊಡಿ", "", "📖"],
    ["ಪೆನ್ಸಿಲ್", "ನನಗೆ ಪೆನ್ಸಿಲ್ ಬೇಕು", "", "✏️"],
    ["ಚೀಲ", "ಚೀಲ ಎಲ್ಲಿ?", "", "🎒"],
    ["ಸಹಾಯ", "ನನಗೆ ಸಹಾಯ ಬೇಕು", "help", "🤝"],
    ["ಕ್ಷಮಿಸಿ", "ಕ್ಷಮಿಸಿ, ಗೊತ್ತಿಲ್ಲ", "sorry", "😔"],
  ],
  6: [
    ["ನೀರು", "ನನಗೆ ನೀರು ಬೇಕು", "", "💧"],
    ["ಇಲ್ಲಿ", "ಇಲ್ಲಿ ನೋವಿದೆ", "here", "👇"],
    ["ನಿನ್ನೆ", "ನಿನ್ನೆಯಿಂದ ಜ್ವರ ಇದೆ", "yesterday", "🗓️"],
    ["ನಿಧಾನವಾಗಿ", "ನಿಧಾನವಾಗಿ ಹೇಳಿ", "slowly", "🐢"],
    ["ಸಹಾಯ", "ನನಗೆ ಸಹಾಯ ಬೇಕು", "help", "🤝"],
  ],
};
/** "Please give me carrots", for every vegetable with a photo. */
const vegetable = (word: string[]): Step => ({
  word,
  sentence: [
    word[0] + " ಕೊಡಿ",
    word[1] + " kodi",
    "Please give me: " + word[2].toLowerCase(),
    word[3] + " கொடுங்கள்",
    word[4] + " दीजिए",
    word[5] + " തരൂ",
  ],
  picture: pictures[word[0]],
  emoji: "🧺",
});
/** Lessons of up to five words for a place. The market has more, for its vegetables. */
export function lessons(id: number): Step[][] {
  const first = plan[id].map(([word, sentence, name, emoji]) => ({
    word: find(word),
    sentence: find(sentence),
    picture: name ? `/photos/words/${name}.webp` : pictures[word],
    emoji,
  }));
  const all = [first];
  if (id === 2) {
    const taught = new Set(first.map((step) => step.word[0]));
    const rest = scenarios
      .find((s) => s.id === id)!
      .rows.filter(
        ([word]) => pictures[word]?.includes("/veg-") && !taught.has(word),
      )
      .map(vegetable);
    while (rest.length) all.push(rest.splice(0, 5));
  }
  return all;
}
/** Carry on from the first lesson with a word that has not been said yet. */
export function nextLesson(all: Step[][], book: Book) {
  const at = all.findIndex((steps) =>
    steps.some(({ word }) => !book[word[0]]?.skills.conversation),
  );
  return Math.max(0, at);
}
const letters = (text: string) => text.replace(/[^\p{L}\p{M}]/gu, "");
/** Is this the lesson word inside its sentence? ಎಡ is, in ಎಡಕ್ಕೆ. */
export const isTarget = (part: string, word: string) =>
  letters(part).startsWith(letters(word.split(" ")[0]));

/** The new word must be heard. In a longer sentence, one other word may be missed. */
export function checkSpoken(step: Step, said: string) {
  const words: HeardWord[] = heardWords(step.sentence[0], said);
  const missed = words.filter((word) => word.heard === false);
  const passed =
    missed.length <= (words.length >= 3 ? 1 : 0) &&
    !missed.some(({ word }) => isTarget(word, step.word[0]));
  return { words, passed };
}
