import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { checkSpoken, isTarget, lessons, nextLesson } from "./src/lessons.ts";
import { scenarios } from "./src/learning.ts";
const prompts = readFileSync("IMAGE-PROMPTS.md", "utf8");
test("every lesson word has all its meanings, a picture and a sentence that uses it", () => {
  for (const { id } of scenarios) {
    const all = lessons(id);
    assert.equal(all[0].length, 5);
    for (const step of all.flat()) {
      for (const row of [step.word, step.sentence]) {
        assert.equal(row.length, 6);
        assert.ok(row.every(Boolean));
      }
      assert.ok(step.sentence[0].split(/\s+/).some((part) => isTarget(part, step.word[0])), step.sentence[0]);
      const name = step.picture.match(/^\/photos\/words\/(.+)\.webp$/)?.[1];
      if (name) assert.ok(prompts.includes("`" + name + ".png`"), name);
      assert.ok(existsSync("public" + step.picture), step.picture);
      assert.equal(checkSpoken(step, step.sentence[0]).passed, true, step.sentence[0]);
      assert.equal(checkSpoken(step, "ಹೌದು").passed, false);
    }
  }
});
test("the new word must be heard, and a longer sentence may miss one other word", () => {
  const step = lessons(4)[0][3];
  assert.equal(step.word[2], "Ticket");
  assert.equal(checkSpoken(step, "ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಟಿಕೆಟ್ ಕೊಡಿ").passed, true);
  assert.equal(checkSpoken(step, "ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಒಂದು ಕೊಡಿ").passed, false);
  assert.equal(checkSpoken(step, "ಟಿಕೆಟ್ ಕೊಡಿ").passed, false);
});
test("a finished lesson leads to the next one", () => {
  const all = lessons(2);
  assert.ok(all.length > 5);
  assert.equal(nextLesson(all, {}), 0);
  const book = Object.fromEntries(all[0].map(({ word }) => [word[0], { skills: { conversation: 1 } }]));
  assert.equal(nextLesson(all, book), 1);
});
