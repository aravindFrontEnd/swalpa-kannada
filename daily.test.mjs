import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { deck, dailyPlan, restoreDaily, dailyKey } from "./src/dailyDeck.ts";
import { vocabulary } from "./src/learning.ts";
import { lines } from "./src/content.ts";
import { presetAudio } from "./src/lessonAudio.ts";
import examples from "./src/presets.json" with { type: "json" };
test("illustrated daily cycle visits every word with three distinct choices per exercise", () => {
  const seen = new Set();
  for (let day = 20811; day < 20811 + deck.length; day++) {
    const plan = dailyPlan(day),
      w = plan.card.row[0];
    assert.ok(!seen.has(w));
    seen.add(w);
    assert.equal(statSync("public" + plan.card.art).isFile(), true);
    assert.ok(
      plan.tasks.includes("picture") && plan.tasks.includes("sentence"),
    );
    const sentence = examples[w];
    assert.equal(sentence[0].split(w).length, 2, w);
    assert.ok(sentence[0].replace(w, "").trim().length > 1, w);
    for (let i = 0; i < 3; i++) {
      const options = plan.choices(i);
      assert.deepEqual(options, dailyPlan(day).choices(i));
      assert.equal(options.filter((c) => c === plan.card).length, 1);
      assert.equal(new Set(options.map((c) => c.art)).size, 3);
      for (let j = 2; j < 6; j++)
        assert.equal(new Set(options.map((c) => c.row[j])).size, 3);
    }
  }
  assert.equal(seen.size,deck.length);
  assert.ok(deck.length>=330);
  assert.equal(dailyPlan(20811).index, dailyPlan(20811 + deck.length).index);
});
test("complete examples in six fields with no blank markers, mixed scripts or separators", () => {
  const scripts = [
    /\p{Script=Kannada}/u,
    /\p{Script=Latin}/u,
    /\p{Script=Latin}/u,
    /\p{Script=Tamil}/u,
    /\p{Script=Devanagari}/u,
    /\p{Script=Malayalam}/u,
  ];
  for (const row of vocabulary.filter(
    (r) =>
      r.length === 6 &&
      !lines.some((l) => l[0] === r[0]) &&
      r[2] !== "Puff of breath",
  )) {
    const example = examples[row[0]];
    assert.equal(example?.length, 6, row[0]);
    assert.ok(example[0].includes(row[0]));
    for (const [i, field] of example.entries()) {
      assert.doesNotMatch(field, /[|_]/);
      assert.match(field, scripts[i]);
      for (const letter of field.match(/\p{L}/gu) || [])
        assert.match(letter, scripts[i], row[0]);
    }
  }
});
test("new date clears unfinished daily progress", () => {
  const yesterday = { day: 100, step: 1, attempts: [true], solved: false };
  globalThis.localStorage = {
    getItem: (key) => (key === dailyKey ? JSON.stringify(yesterday) : null),
  };
  assert.deepEqual(restoreDaily(100), yesterday);
  assert.equal(restoreDaily(101).step, 0);
  delete globalThis.localStorage;
});
test("all lesson terms use a bundled playable file", () => {
  const missing = [];
  for (const [word] of vocabulary) {
    const url = presetAudio(word);
    if (!url) {
      missing.push(word);
      continue;
    }
    const file = readFileSync("public" + url);
    assert.ok(file.length > 1000);
    assert.match(url, /^\/lesson-voice\/[a-f0-9]+\.wav$/);
      assert.equal(file.toString("ascii", 8, 12), "WAVE");
  }
  assert.equal(missing.length, 0);
});
