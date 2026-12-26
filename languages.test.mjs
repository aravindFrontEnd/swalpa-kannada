import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { tongues, written } from "./src/languages.ts";
import { label, labels, meaning, menuNames, menuTongues, words } from "./src/translations.ts";
import { vocabulary, scenarios } from "./src/learning.ts";
import { lessons } from "./src/lessons.ts";

const files = readdirSync("src", { recursive: true }).filter((name) => /\.tsx?$/.test(name) && !/^(translations|learning)\.ts$/.test(name));
const texts = [...new Set(files.flatMap((name) => [...readFileSync("src/" + name, "utf8").matchAll(/"([^"\n|]+(?:\|[^"\n|]+){3})"/g)].map(([, text]) => text)))];
test("The menu offers every language Sarvam supports", () => {
  assert.deepEqual([...menuTongues].sort(), Object.keys(tongues).sort());
  assert.equal(new Set(menuNames).size, 11);
});
test("Every label is written in every language", () => {
  assert.ok(texts.length > 90);
  for (const text of texts)
    menuTongues.forEach((id, i) => {
      const shown = label(text, i);
      assert.ok(written(shown, id), `${id}: ${text.split("|")[0]} -> ${shown}`);
    });
  const used = new Set(texts.map((text) => text.split("|")[0]));
  assert.deepEqual([...labels.keys()].filter((key) => !used.has(key)), []);
});
test("Every word and lesson sentence has its meaning in every language", () => {
  const rows = [...vocabulary, ...scenarios.flatMap(({ id }) => lessons(id).flat().flatMap((step) => [step.word, step.sentence]))];
  for (const row of rows)
    menuTongues.forEach((id, i) => {
      // A Kannada reader sees the English, because the Kannada is the answer.
      const shown = meaning(row, i), expected = id === "kn" ? "en" : id;
      assert.ok(written(shown, expected), `${id}: ${row[2]} -> ${shown}`);
    });
  assert.equal(words.size, new Set(vocabulary.map((row) => row[2])).size);
  // A sentence saved from a chat keeps the learner's own words.
  assert.equal(meaning(["ಸರಿ", "Sari", "சரி", "சரி", "சரி", "சரி"], 5), "சரி");
});
