import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  scenarios,
  dueFirst,
  spokenMatches,
  families,
  joins,
  digits,
  vocabulary,
} from "./src/learning.ts";
import { topics } from "./src/topics.ts";
import { nearest } from "./src/colours.ts";
import { lessonStore } from "./server/lessons.ts";
test("each scenario has its own five-item practice set and prioritises missed words", () => {
  assert.deepEqual(
    scenarios.map((s) => s.id),
    [0, 1, 2, 4],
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
test("full catalogue and unique colours", () => {
  assert.equal(families.flat().length, 510);
  assert.equal(joins.flat().length, 1156);
  assert.equal(digits.length, 10);
  assert.equal(topics.flatMap((t) => t.cards).length, 439);
  const colors = topics[0].cards;
  assert.equal(new Set(colors.map((c) => c.art)).size, 100);
  for (const card of colors) assert.equal(nearest(card.art, colors), card);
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

import {
  pictureRound,
  pictureCount,
  photos,
  roundArt,
} from "./src/picturePractice.ts";
test("picture rounds reach all cards and rotate the photo after a miss", () => {
  const images = new Set();
  for (const { cards } of topics) {
    const saved = {};
    for (const c of cards)
      if (c.art.startsWith("/")) {
        assert.equal(photos(c).length, 2);
        for (const file of photos(c)) {
          assert.match(file, /^\/photos\//);
          images.add(file);
        }
      }
    for (let n = 0; n < Math.ceil(cards.length / 8); n++) {
      const round = pictureRound(cards, saved);
      assert.equal(new Set(round).size, 8);
      for (const i of round)
        saved[cards[i].row[0]] = {
          picture: { attempts: 1, correct: 1, last: n },
        };
    }
    assert.equal(pictureCount(cards, saved), cards.length);
    const c = cards.at(-1);
    saved[c.row[0]].picture.correct = 0;
    assert.equal(pictureRound(cards, saved)[0], cards.length - 1);
    if (c.variants) assert.equal(roundArt(c, saved), c.variants[0]);
  }
  assert.equal(images.size, 584);
});
