import test from "node:test";
import assert from "node:assert/strict";
import { recap } from "./src/arcade/recap.ts";
import { prompts } from "./src/arcade/ride.ts";
import {
  book,
  reviewRows,
  savedPhrases,
  sendToReview,
  vocabulary,
} from "./src/learning.ts";
const turn = (original, kannada = "", unclear = false) => ({
  original,
  unclear,
  move: { kannada, roman: kannada && "roman" },
  driver: "Ravi",
  reply: { kn: "ಸರಿ", roman: "Sari", en: "Okay", ta: "சரி" },
});
test("Recap separates Kannada, sentences to learn and unclear messages", () => {
  const r = recap([
    turn("ನೀರು ಕೊಡಿ!", "ನೀರು ಕೊಡಿ!"),
    turn("How much?", "ಎಷ್ಟು?"),
    turn("asdf", "", true),
    turn("120", "120"),
    turn(prompts.change, "ಬೇರೆ ಆಟೋ ಕರೆಯಿರಿ"),
  ]);
  assert.deepEqual(r.said.map((s) => s.original), ["ನೀರು ಕೊಡಿ!"]);
  assert.deepEqual(r.learn.map((s) => s.original), ["How much?"]);
  assert.deepEqual(r.missed, ["asdf"]);
  assert.ok(r.words.includes("ನೀರು"));
  assert.equal(r.messages, 4);
});
test("A rejected driver reply does not count against the learner", () => {
  const r = recap([turn("Go for ₹120?", "120 ರೂಪಾಯಿಗೆ ಬರ್ತೀರಾ?", true)]);
  assert.deepEqual(r.missed, []);
  assert.equal(r.learn.length, 1);
});
test("Repeats collapse, the list stays short and phrases said later are done", () => {
  const many = Array.from({ length: 8 }, (_, i) => turn("say " + i, "ಮಾತು " + i));
  const r = recap([turn("How much?", "ಎಷ್ಟು?"), ...many, ...many, turn("ಎಷ್ಟು", "ಎಷ್ಟು")]);
  assert.deepEqual(r.learn.map((s) => s.original), ["say 3", "say 4", "say 5", "say 6", "say 7"]);
  assert.equal(r.said.length, 1);
  assert.deepEqual(recap([]).learn, []);
});
test("Review keeps chat sentences, avoids duplicates and stays bounded", () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, v),
  };
  const word = vocabulary.find((row) => row.length > 2)[0];
  assert.ok(sendToReview([["ಇದು ಹೊಸ ಮಾತು", "Idu hosa maatu", "This is new"], [word, "x", "y"]]));
  assert.ok(sendToReview([["ಇದು ಹೊಸ ಮಾತು", "Idu hosa maatu", "This is new"]]));
  assert.equal(savedPhrases().length, 1);
  assert.equal(reviewRows().length, vocabulary.length + 1);
  assert.ok(book()["ಇದು ಹೊಸ ಮಾತು"].due <= Date.now());
  assert.ok(book()[word].due <= Date.now());
  sendToReview(Array.from({ length: 70 }, (_, i) => ["ಮಾತು " + i, "m", "n"]));
  assert.equal(savedPhrases().length, 60);
  store.set("swalpa-phrases-1", "broken");
  assert.deepEqual(savedPhrases(), []);
  globalThis.localStorage.setItem = () => {
    throw new Error("full");
  };
  globalThis.window = new EventTarget();
  assert.equal(sendToReview([["ಅ ಆ", "a", "b"]]), false);
  delete globalThis.localStorage;
  delete globalThis.window;
});
