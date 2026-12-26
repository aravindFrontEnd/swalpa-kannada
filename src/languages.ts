/** The languages Sarvam can hear, translate and speak aloud. Kannada is the one being taught. */
export const tongues = {
  en: { name: "English", letters: /[a-z]/gi },
  hi: { name: "Hindi", letters: /[अ-ह]/gu },
  ta: { name: "Tamil", letters: /[அ-ஹ]/gu },
  te: { name: "Telugu", letters: /[అ-హ]/gu },
  ml: { name: "Malayalam", letters: /[അ-ഹ]/gu },
  mr: { name: "Marathi", letters: /[अ-ह]/gu },
  bn: { name: "Bengali", letters: /[অ-হ]/gu },
  gu: { name: "Gujarati", letters: /[અ-હ]/gu },
  pa: { name: "Punjabi", letters: /[ਅ-ਹ]/gu },
  od: { name: "Odia", letters: /[ଅ-ହ]/gu },
  kn: { name: "Kannada", letters: /[ಅ-ಹ]/gu },
} as const;
export type Tongue = keyof typeof tongues;
export const isTongue = (value: unknown): value is Tongue =>
  typeof value === "string" && Object.hasOwn(tongues, value);

/** Hindi and Marathi share one script, so a script can mean several languages. */
export function scriptTongues(text: string): Tongue[] {
  const counts = (Object.keys(tongues) as Tongue[])
    .filter((id) => id !== "en")
    .map((id) => ({ id, count: text.match(tongues[id].letters)?.length ?? 0 }));
  const most = Math.max(...counts.map((c) => c.count));
  return most ? counts.filter((c) => c.count === most).map((c) => c.id) : [];
}
export const written = (text: unknown, language: Tongue): text is string =>
  typeof text === "string" &&
  (language === "en"
    ? !scriptTongues(text).length && /[a-z]/i.test(text)
    : scriptTongues(text).includes(language));
