import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  scenarios,
  pictures,
  dueFirst,
  spokenMatches,
  vocabulary,
} from "./src/learning.ts";
import { existsSync } from "node:fs";
import { presetAudio } from "./src/lessonAudio.ts";
import { lessonStore } from "./server/lessons.ts";
test("each scenario has its own five-item practice set and prioritises missed words", () => {
  assert.deepEqual(
    scenarios.map((s) => s.id),
    [0, 1, 2, 4, 5, 6],
  );
  for (const scenario of scenarios) {
    const rows = scenario.rows;
    assert.ok(rows.length >= 5);
    const word = rows.at(-1)[0];
    const first = assess(undefined, "recognition", true, 0);
    const sameDay = assess(first, "recall", true, 1000);
    assert.equal(sameDay.retained, false);
    const remembered = assess(sameDay, "reading", true, 86400000);
    assert.equal(remembered.retained, true);
    const b = { [word]: assess(remembered, "recall", false, 86400001) };
    assert.equal(dueFirst(rows, b, 86400002)[0][0], word);
  }
});
test("every warm-up word has its meanings, a clip and any picture on disk", () => {
  for (const { rows } of scenarios)
    for (const row of rows) {
      assert.equal(row.length, 6);
      assert.ok(row.every(Boolean), row[2]);
      assert.ok(existsSync("public" + presetAudio(row[0])), row[2]);
      const picture = pictures[row[0]];
      if (picture) assert.ok(existsSync("public" + picture), picture);
    }
});
test("only words actually used can earn conversation credit", () => {
  assert.ok(spokenMatches("ನೀರು, ಕೊಡಿ!").includes("ನೀರು"));
  assert.deepEqual(spokenMatches("water please"), []);
  assert.deepEqual(spokenMatches("ನೀರುನೀರು"), []);
});
test("speech storage only accepts catalogue content", () => {
  const db = lessonStore(":memory:");
  db.put("1", vocabulary[0][0], "cached clip");
  db.put("2", "private sentence", "user speech");
  assert.equal(db.get("1"), "cached clip");
  assert.equal(db.get("2"), undefined);
  db.close();
});
import { outcome, suggest } from "./src/learning.ts";
test("delayed recall rewards the previous mode and muted practice skips listening", () => {
  const prior = {
    ...assess(undefined, "listening", true, 0),
    lastMode: "listening",
  };
  assert.deepEqual(outcome({}, prior, "recall", true, 10), {});
  const stats = outcome({}, prior, "recall", true, 86400000);
  assert.equal(stats.listening.hits, 1);
  const ready = {
    ...prior,
    due: Date.now() + 100000,
    skills: { recognition: 1, recall: 1 },
  };
  assert.equal(
    suggest(ready, stats, true, () => 0.5),
    "listening",
  );
  assert.equal(
    suggest(ready, stats, false, () => 0.5),
    "reading",
  );
});
