// Portable SQL for an optional private PostgreSQL/Supabase catalogue.
// Deliberately export only public lesson text, never learners or API credentials.
import { writeFileSync, mkdirSync } from "node:fs";
import examples from "./src/presets.json" with { type: "json" };
import { vocabulary, extraLetters } from "./src/learning.ts";
import { deck, wordLibrary } from "./src/dailyDeck.ts";
import { presetAudio } from "./src/lessonAudio.ts";
import { topics } from "./src/topics.ts";
const cards = new Map(
  [...extraLetters, ...vocabulary].map((row) => [row[0], row]),
);
const quote = (s) => "'" + s.replaceAll("'", "''") + "'";
const artwork = new Map(
  [...topics.flatMap((t) => t.cards), ...deck].map((c) => [c.row[0], c.art]),
);
const alternates = new Map(
  topics.flatMap((t) => t.cards.map((c) => [c.row[0], c.variants])),
);
const values = Array.from(cards, ([word, row]) => {
  const art = artwork.get(word);
  return (
    "(" +
    quote(word) +
    "," +
    quote(
      JSON.stringify({
        row,
        art,
        variants: alternates.get(word),
        example: examples[word],
        audio: presetAudio(word),
      }),
    ) +
    "::jsonb)"
  );
});
mkdirSync("artifacts", { recursive: true });
writeFileSync(
  "artifacts/catalogue.sql",
  `BEGIN;
CREATE TABLE IF NOT EXISTS public.swalpa_catalogue(word text PRIMARY KEY, card jsonb NOT NULL);
ALTER TABLE public.swalpa_catalogue ENABLE ROW LEVEL SECURITY;
INSERT INTO public.swalpa_catalogue(word,card) VALUES
${values.join(",\n")}
ON CONFLICT(word) DO UPDATE SET card=excluded.card;
COMMIT;
`,
);
console.log(cards.size, "public entries written to artifacts/catalogue.sql");

// Readable standalone vocabulary export. File paths are relative to public/.
function languages([kn, roman, en, ta, hi, ml]) {
  return { kn, roman, en, ta, hi, ml };
}
const words = wordLibrary.map((row) => {
  const word = row[0],
    art = artwork.get(word);
  const audio = presetAudio(word);
  return {
    ...languages(row),
    example: languages(examples[word]),
    ...(art?.startsWith("/")
      ? {
          image: art.slice(1),
          alternateImages: alternates.get(word)?.map((path) => path.slice(1)),
        }
      : art?.startsWith("#")
        ? { colour: art }
        : art
          ? { count: Number(art.slice(1)) }
          : {}),
    audio: audio?.slice(1),
  };
});
writeFileSync(
  "artifacts/vocabulary.json",
  JSON.stringify(words, null, 2) + "\n",
);
console.log(words.length, "entries written to artifacts/vocabulary.json");
